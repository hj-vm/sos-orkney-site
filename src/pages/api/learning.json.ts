import type { APIRoute } from "astro";
import { getLearningTopics } from "../../utils/learning";

/**
 * Learning topics for the SOS app: published topics with "App" ticked under
 * "Show on", sorted by their "Order" field.
 *
 * Public, read-only, and readable from any origin. The app depends on this
 * shape, so don't rename or remove keys without updating the app.
 */
export const prerender = false;

const HEADERS = {
	"Content-Type": "application/json; charset=utf-8",
	"Access-Control-Allow-Origin": "*",
	"Cache-Control": "public, max-age=300",
};

export const GET: APIRoute = async ({ cache }) => {
	const { topics, cacheHint, error } = await getLearningTopics("App");

	if (error) {
		console.error("[api/learning] Failed to load topics:", error);
		cache?.set(false);
		return new Response(JSON.stringify({ error: "Learning is unavailable" }), {
			status: 500,
			headers: { ...HEADERS, "Cache-Control": "no-store" },
		});
	}

	if (cache?.enabled) cache.set(cacheHint);

	const updatedAt = topics.reduce<Date | null>((latest, { data }) => {
		return !latest || data.updatedAt > latest ? data.updatedAt : latest;
	}, null);

	const body = {
		updatedAt: updatedAt?.toISOString() ?? null,
		topics: topics.map(({ id, data }) => ({
			id,
			title: data.title,
			cardSummary: data.card_summary?.trim() || null,
			content: data.content ?? [],
		})),
	};

	return new Response(JSON.stringify(body), { headers: HEADERS });
};
