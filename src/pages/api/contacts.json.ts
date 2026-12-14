import type { APIRoute } from "astro";
import { getEmDashCollection, type TaxonomyTerm } from "emdash";

/**
 * GET /api/contacts.json
 *
 * The support services directory, read by the SOS app. Public: no key needed.
 * Only published contacts are included, sorted by name. Optional fields that
 * are empty in the CMS come through as null.
 */

export const prerender = false;

const AGE_GROUP_ORDER = ["young", "adult", "older-adult"];

const HEADERS = {
	"Content-Type": "application/json; charset=utf-8",
	"Access-Control-Allow-Origin": "*",
	"Cache-Control": "public, max-age=300",
};

function text(value: string | undefined): string | null {
	return value?.trim() || null;
}

function termSlugs(
	terms: Record<string, TaxonomyTerm[]> | undefined,
	taxonomy: string,
): string[] {
	return (terms?.[taxonomy] ?? []).map((term) => term.slug);
}

export const GET: APIRoute = async ({ cache }) => {
	const { entries, cacheHint, error } = await getEmDashCollection("contacts", {
		status: "published",
		orderBy: { title: "asc" },
	});
	if (error) {
		console.error("[api/contacts] Failed to load contacts:", error);
		// Never cache a failure under the route rule's lifetime.
		cache?.set(false);
		return new Response(JSON.stringify({ error: "Contacts are unavailable" }), {
			status: 500,
			headers: { ...HEADERS, "Cache-Control": "no-store" },
		});
	}
	if (cache?.enabled) cache.set(cacheHint);

	let updatedAt = 0;
	const contacts = entries.map((entry) => {
		const { data } = entry;
		const updated = data.updatedAt.getTime();
		if (updated > updatedAt) updatedAt = updated;

		return {
			id: entry.id,
			name: data.title.trim(),
			description: text(data.description),
			location: termSlugs(data.terms, "location")[0] ?? null,
			ageGroups: termSlugs(data.terms, "age_group").sort(
				(a, b) => AGE_GROUP_ORDER.indexOf(a) - AGE_GROUP_ORDER.indexOf(b),
			),
			phone: text(data.phone),
			text: text(data.text_number),
			textMessage: text(data.text_message),
			email: text(data.email),
			website: text(data.website),
			openingHours: text(data.opening_hours),
			outOfHoursNumber: text(data.out_of_hours),
			address: text(data.address),
			forFriendsAndFamily: Boolean(data.friends_and_family),
		};
	});

	const body = {
		updatedAt: updatedAt ? new Date(updatedAt).toISOString() : null,
		contacts,
	};
	return new Response(JSON.stringify(body), { headers: HEADERS });
};
