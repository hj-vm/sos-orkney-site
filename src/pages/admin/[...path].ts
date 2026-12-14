import type { APIRoute } from "astro";

/**
 * /admin and anything under it redirects to the EmDash admin, whose path
 * (/_emdash/admin) is fixed by EmDash. Subpaths and query strings carry over,
 * e.g. /admin/content/contacts -> /_emdash/admin/content/contacts.
 */

export const prerender = false;

export const GET: APIRoute = ({ params, url, redirect }) => {
	const rest = params.path ? `/${params.path}` : "";
	return redirect(`/_emdash/admin${rest}${url.search}`, 302);
};
