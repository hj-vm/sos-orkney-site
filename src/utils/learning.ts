import { getEmDashCollection } from "emdash";
import { type Place, shownOn } from "./show-on";

/** Published Learning topics for the app or the website, in order. */
export async function getLearningTopics(place: Place) {
	const { entries, cacheHint, error } = await getEmDashCollection("learning", {
		status: "published",
		orderBy: { created_at: "asc", id: "asc" },
	});
	return { topics: shownOn(entries, place), cacheHint, error };
}
