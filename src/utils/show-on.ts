/** The options of the "Show on" field, exactly as stored. */
export type Place = "App" | "Website";

interface ShowOnData {
	show_on?: readonly string[] | null;
	sort_order?: number | null;
}

/** Whether an entry's "Show on" field includes the given place. */
export function isShownOn(data: ShowOnData, place: Place): boolean {
	return data.show_on?.includes(place) ?? false;
}

function orderOf(data: ShowOnData): number {
	return data.sort_order ?? Number.MAX_SAFE_INTEGER;
}

/**
 * The entries for the app or the website, lowest "Order" first and blanks last.
 * Ties keep the order they came in.
 *
 * EmDash can't filter on a multi-select field and sorts blanks first, so both
 * are done here rather than in the query.
 */
export function shownOn<T extends { data: ShowOnData }>(entries: T[], place: Place): T[] {
	return entries
		.filter(({ data }) => isShownOn(data, place))
		.sort((a, b) => orderOf(a.data) - orderOf(b.data));
}
