import type { APIRoute } from "astro";
import { getEmDashCollection } from "emdash";
import { shownOn } from "../../utils/show-on";

/**
 * Videos for the SOS app: published videos with "App" ticked under "Show on",
 * sorted by their "Order" field.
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
	const { entries, cacheHint, error } = await getEmDashCollection("videos", {
		status: "published",
		orderBy: { created_at: "asc", id: "asc" },
	});

	if (error) {
		console.error("[api/videos] Failed to load videos:", error);
		cache?.set(false);
		return new Response(JSON.stringify({ error: "Videos are unavailable" }), {
			status: 500,
			headers: { ...HEADERS, "Cache-Control": "no-store" },
		});
	}

	if (cache?.enabled) cache.set(cacheHint);

	const videos = shownOn(entries, "App");
	const updatedAt = videos.reduce<Date | null>((latest, { data }) => {
		return !latest || data.updatedAt > latest ? data.updatedAt : latest;
	}, null);

	const body = {
		updatedAt: updatedAt?.toISOString() ?? null,
		videos: videos.map(({ id, data }) => ({
			id,
			title: data.title,
			url: data.video_url,
			source: data.source?.trim() || null,
		})),
	};

	return new Response(JSON.stringify(body), { headers: HEADERS });
};
