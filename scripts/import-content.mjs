/**
 * Creates the Learning and Videos collections and their entries on a deployed
 * site, from seed/seed.json. (Deploying doesn't: the seed only fills a new
 * database.)
 *
 *   EMDASH_TOKEN=... node scripts/import-content.mjs https://your-site
 *
 * Safe to run again: anything that already exists is left as it is. Requests
 * go one at a time, and are retried, to suit the Workers free plan.
 */
import { readFile } from "node:fs/promises";

const COLLECTIONS = ["learning", "videos"];
const [site] = process.argv.slice(2);
const token = process.env.EMDASH_TOKEN;
if (!site || !token) {
	console.error("Usage: EMDASH_TOKEN=... node scripts/import-content.mjs https://your-site");
	process.exit(1);
}

/** Returns the response data, or null when the status is in `allow`. */
async function api(method, path, { body, allow = [] } = {}) {
	for (let attempt = 1; ; attempt++) {
		let problem;
		try {
			const response = await fetch(new URL(`/_emdash/api${path}`, site), {
				method,
				headers: {
					Authorization: `Bearer ${token}`,
					"Content-Type": "application/json",
					"X-EmDash-Request": "1",
				},
				body: body && JSON.stringify(body),
			});
			if (allow.includes(response.status)) return null;
			const text = await response.text();
			if (response.ok) return JSON.parse(text).data;
			problem = `${response.status} ${text.slice(0, 300)}`;
			if (response.status < 500) attempt = Infinity;
		} catch (error) {
			problem = error.message;
		}
		if (attempt >= 5) throw new Error(`${method} ${path} failed: ${problem}`);
		await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
	}
}

const seed = JSON.parse(await readFile(new URL("../seed/seed.json", import.meta.url), "utf8"));

for (const name of COLLECTIONS) {
	const { fields, ...collection } = seed.collections.find(({ slug }) => slug === name);

	if (!(await api("GET", `/schema/collections/${name}`, { allow: [404] }))) {
		await api("POST", "/schema/collections", { body: collection, allow: [409] });
		console.log(`Created collection: ${collection.label}`);
	}

	const existingFields = await api("GET", `/schema/collections/${name}/fields`);
	for (const field of fields) {
		if (existingFields.items.some(({ slug }) => slug === field.slug)) continue;
		await api("POST", `/schema/collections/${name}/fields`, { body: field, allow: [409] });
		console.log(`Created field: ${field.label}`);
	}

	for (const { slug, data } of seed.content[name]) {
		const path = `/content/${name}`;
		const existing = await api("GET", `${path}/${slug}`, { allow: [404] });
		if (existing) {
			console.log(`Already there (${existing.item.status}): ${data.title}`);
			continue;
		}
		const { item } = await api("POST", path, { body: { slug, data } });
		await api("POST", `${path}/${item.id}/publish`, { body: {} });
		console.log(`Published: ${data.title} (${data.show_on.join(", ")})`);
	}
}
console.log("Done.");
