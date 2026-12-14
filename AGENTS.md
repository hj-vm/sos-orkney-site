This is an EmDash site -- a CMS built on Astro with a full admin UI.

## Commands

```bash
npm run dev              # Start the Astro dev server
npx emdash types      # Regenerate TypeScript types from a running site
```

The admin UI is at `http://localhost:4321/_emdash/admin`. `/admin` (and anything under it) redirects there, via `src/pages/admin/[...path].ts`; EmDash's own admin path can't be changed.

## Key Files

| File                     | Purpose                                                                            |
| ------------------------ | ---------------------------------------------------------------------------------- |
| `astro.config.mjs`       | Astro config with `emdash()` integration and D1 database (no media storage yet)    |
| `src/live.config.ts`     | EmDash loader registration (boilerplate -- don't modify)                           |
| `seed/seed.json`         | Schema + initial contacts, applied only to a new, empty database                   |
| `emdash-env.d.ts`        | Generated types for collections (auto-regenerated on dev server start)             |
| `src/layouts/Base.astro` | Base layout with EmDash wiring (site settings, page contributions)                 |
| `src/pages/`             | Astro pages -- all server-rendered                                                 |

## Skills

Agent skills are in `.agents/skills/`. Load them when working on specific tasks:

- **building-emdash-site** -- Querying content, rendering Portable Text, schema design, seed files, site features (menus, widgets, search, SEO, comments, bylines). Start here.
- **creating-plugins** -- Building EmDash plugins with hooks, storage, admin UI, API routes, and Portable Text block types.
- **emdash-cli** -- CLI commands for content management, seeding, type generation, and visual editing flow.

## Documentation

The EmDash docs are available as an MCP server at `https://docs.emdashcms.com/mcp`. When you need to verify an API, hook, config option, field type, or pattern, call `search_docs` against the live documentation rather than relying on training-data recall. The docs reflect current behaviour; assumptions may not.

This template ships with `.mcp.json`, `.cursor/mcp.json`, and `.vscode/mcp.json` so Claude Code, Cursor, and VS Code auto-discover the docs server. Other tools (OpenCode, Windsurf, etc.) need a manual one-time setup -- see [docs.emdashcms.com/docs-mcp](https://docs.emdashcms.com/docs-mcp).

## Rules

- All content pages must be server-rendered (`output: "server"`). No `getStaticPaths()` for CMS content.
- Image fields are objects (`{ src, alt }`), not strings. Use `<Image image={...} />` from `"emdash/ui"`.
- `entry.id` is the slug (for URLs). `entry.data.id` is the database ULID (for API calls like `getEntryTerms`).
- When Astro's cache is enabled, pass content-query hints to `Astro.cache.set(cacheHint)`. Use the `WithCacheHint` variants for site settings, menus, taxonomies, and widget areas rendered by cached routes.
- Taxonomy names in queries must match the seed's `"name"` field exactly (e.g., `"category"` not `"categories"`).
- **Style with Tailwind CSS (v4) utility classes.** All styling goes through Tailwind. Don't add `<style>` blocks, separate CSS files, or other styling libraries. `src/styles/global.css` (imported once in `Base.astro`) holds `@import "tailwindcss"` plus any design tokens in an `@theme` block and the rare base rule Tailwind utilities can't express. Tailwind runs as a Vite plugin (`@tailwindcss/vite` in `astro.config.mjs`); there is no `tailwind.config.js`.

## This Template

Started from EmDash's general-purpose starter. Posts, pages, categories, tags, the primary menu, the sidebar widgets and site search have all been removed: the CMS currently holds only the `contacts` collection. EmDash creates empty `category` and `tag` taxonomies (attached to the non-existent `posts`) on any new database; they are harmless and can be ignored or deleted in the admin.

Tailwind CSS is installed for styling, but no design has been applied yet: there are no custom fonts and no styled layouts. Tailwind's preflight resets browser defaults, so headings, lists and links render unstyled until classes are added. The site has only a placeholder home page (site title and tagline) and a 404 page; the public site's look and content are still to be decided.

## Pages

| Page | Path | What it shows                        |
| ---- | ---- | ------------------------------------ |
| Home | `/`  | Placeholder: site title and tagline |
| 404  | any  | Not found message                    |
| Admin shortcut | `/admin/*` | 302 redirect to `/_emdash/admin/*` |

### Contacts endpoint

`GET /api/contacts.json` (`src/pages/api/contacts.json.ts`) serves the `contacts` collection to the SOS app. It is public (no key), sends `Access-Control-Allow-Origin: *` and `Cache-Control: public, max-age=300` (for browsers and the app), and includes published contacts only, sorted by name. Shape:

```json
{
  "updatedAt": "ISO date of the most recently changed contact",
  "contacts": [
    {
      "id": "slug",
      "name": "string",
      "description": "string | null",
      "location": "orkney | national | null",
      "ageGroups": ["young", "adult", "older-adult"],
      "phone": "string | null",
      "text": "string | null",
      "textMessage": "string | null",
      "email": "string | null",
      "website": "string | null",
      "openingHours": "string | null",
      "outOfHoursNumber": "string | null",
      "address": "string | null",
      "forFriendsAndFamily": true
    }
  ]
}
```

The app depends on this shape: don't rename or remove keys without updating the app.

### Caching

Route caching is on, using Cloudflare Workers Cache (`cache.provider: cacheCloudflare()` and `routeRules` in `astro.config.mjs`). A cache hit is served without running the Worker. Every public route needs a rule; currently `/` and `/api/contacts.json`, both `maxAge: 3600, swr: 60`. The endpoint passes EmDash's `cacheHint` (tags: `contacts` plus each entry id), so EmDash purges it when a contact is published, unpublished, deleted or restored; `maxAge` only bounds staleness if a purge fails (Cloudflare limits purges to 5/minute and failures are silent). The `all` tag on every rule is an emergency switch: Settings > Cache in the admin ("Also refresh pages tagged all") clears everything. `astro dev` never caches; check headers (`Cloudflare-CDN-Cache-Control`, `Cache-Tag`) with a production build via `astro preview`. Error responses must call `cache.set(false)`. Never add a root-level rest-parameter rule: it would also match `/_emdash/`.

### First deploy

A new database gets the schema from `seed/seed.json` on first request; the 39 contacts are only imported if "Sample content" (the default) is chosen in the setup wizard's "How do you want to start?" step, not "Empty site".

## Schema

- `contacts` collection: the support services directory that the SOS app fetches. It has no public page on the site. Fields: `title` (labelled Name), `description`, `phone`, `text_number` (labelled Text), `text_message` (the message to pre-fill when texting `text_number`, e.g. SHOUT), `email`, `website` (url), `opening_hours`, `out_of_hours` (labelled Out-of-hours number), `address`, `friends_and_family` (boolean).
- Taxonomies on `contacts`: `location` (Orkney / National) and `age_group` (Young / Adult / Older adult).
- No menus or widget areas.

Site settings have `title` and `tagline`.

## Visual character

None imposed. Define your own.

This template ships without:

- Design tokens -- add colours, fonts and spacing to the `@theme` block in `src/styles/global.css`, which turns them into Tailwind utilities.
- Fonts in `astro.config.mjs` -- the `fonts:` array is empty. Add Google Fonts entries with `cssVariable` bindings if you want web fonts.
- A `components/` directory with styled cards / tag lists / etc. -- build them as needed.

## What to do here

If you're customising this template, the work is to add design, not to subtract it. Reasonable first moves:

1. Decide on one display + one body typeface, add them to `astro.config.mjs`, bind them to `--font-display` and `--font-body` CSS variables.
2. Add your colour palette, type scale and font variables to the `@theme` block in `src/styles/global.css`.
3. Style the layout and pages with Tailwind utility classes directly in the markup.
4. Render Portable Text with Tailwind: style rich-text output through custom components or arbitrary variants on a wrapper (e.g. `[&_h2]:text-2xl`), not a `<style>` block.


## What not to do

- Don't treat this as a finished design. The unstyled output is intentional; shipping it as-is looks unfinished because it is.
- Don't add component libraries (Tailwind UI, shadcn, etc.) without considering what they bring with them. The template is small on purpose.
- Don't style with `<style>` blocks, inline `style=` attributes, or new CSS files. Use Tailwind utilities.
