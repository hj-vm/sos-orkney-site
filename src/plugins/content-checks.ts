import { ContentSaveRejectedError, definePlugin } from "emdash";

const YOUTUBE_ID = /^[\w-]{11}$/;
const VIMEO_PATH = /^\/(?:.+\/)?\d+(?:\/\w+)?\/?$/;

/** Whether a link points at one YouTube or Vimeo video, not a channel or playlist. */
function isVideoLink(value: string): boolean {
	const url = URL.parse(value);
	if (!url || !/^https?:$/.test(url.protocol)) return false;
	const host = url.hostname.replace(/^(?:www|m)\./, "");
	const path = url.pathname.split("/").filter(Boolean);

	if (host === "youtu.be") return YOUTUBE_ID.test(path[0] ?? "");
	if (host === "youtube.com" || host === "youtube-nocookie.com") {
		if (path[0] === "watch") return YOUTUBE_ID.test(url.searchParams.get("v") ?? "");
		return ["embed", "shorts", "live"].includes(path[0]) && YOUTUBE_ID.test(path[1] ?? "");
	}
	if (host === "vimeo.com" || host === "player.vimeo.com") {
		return VIMEO_PATH.test(url.pathname);
	}
	return false;
}

/**
 * Checks on save that EmDash's own field rules can't express:
 *
 * - Learning topics and videos need at least one "Show on" option. EmDash's
 *   "required" rejects a missing value but accepts an empty selection, which
 *   would leave an entry published but shown nowhere.
 * - A video's link must be a YouTube or Vimeo video.
 *
 * Registered under `plugins` in astro.config.mjs; keep the id, version and
 * capabilities the same in both places.
 */
export function createPlugin() {
	return definePlugin({
		id: "content-checks",
		version: "1.0.0",
		capabilities: ["content:write"],
		hooks: {
			// Updates hold only the submitted fields, so a missing key is fine.
			"content:beforeSave": async ({ collection, content }) => {
				if (collection !== "learning" && collection !== "videos") return;

				if (Array.isArray(content.show_on) && content.show_on.length === 0) {
					throw new ContentSaveRejectedError(
						"Choose at least one option for Show on: App, Website or both.",
					);
				}
				if (
					collection === "videos" &&
					typeof content.video_url === "string" &&
					content.video_url !== "" &&
					!isVideoLink(content.video_url)
				) {
					throw new ContentSaveRejectedError(
						"Video link must be the address of a YouTube or Vimeo video.",
					);
				}
			},
		},
	});
}

export default createPlugin;
