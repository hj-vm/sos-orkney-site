import cloudflare from "@astrojs/cloudflare";
import { cacheCloudflare } from "@astrojs/cloudflare/cache";
import react from "@astrojs/react";
import { d1 } from "@emdash-cms/cloudflare";
import { defineConfig } from "astro/config";
import emdash from "emdash/astro";

import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  output: "server",
  adapter: cloudflare(),

  // Cloudflare Workers Cache: a cache hit is served without running the Worker.
  // EmDash purges a collection's tag whenever its live content changes, so
  // maxAge is only a backstop for a purge that fails (purges are rate limited
  // and fail silently). "all" is an emergency tag to clear every cached route
  // from Settings > Cache. Only list public routes here.
  cache: {
    provider: cacheCloudflare(),
  },
  routeRules: {
    "/": { maxAge: 3600, swr: 60, tags: ["all"] },
    "/api/contacts.json": { maxAge: 3600, swr: 60, tags: ["contacts", "all"] },
    "/api/learning.json": { maxAge: 3600, swr: 60, tags: ["learning", "all"] },
    "/api/videos.json": { maxAge: 3600, swr: 60, tags: ["videos", "all"] },
    "/learning": { maxAge: 3600, swr: 60, tags: ["learning", "all"] },
    "/learning/[slug]": { maxAge: 3600, swr: 60, tags: ["learning", "all"] },
  },

  image: {
      layout: "constrained",
      responsiveStyles: true,
	},

  integrations: [
      react(),
      emdash({
          database: d1({ binding: "DB", session: "auto", coalesce: true }),
          // No media storage for now (no R2 bucket), so media uploads are
          // disabled. To enable: add r2({ binding: "MEDIA" }) here and an
          // r2_buckets entry in wrangler.jsonc.
          // Unused areas, hidden from the admin menu. This only removes links.
          admin: {
              hiddenNavItems: [
                  "media",
                  "bylines",
                  "comments",
                  "menus",
                  "redirects",
                  "widgets",
                  "sections",
                  "calendar",
                  "import",
              ],
          },
          plugins: [
              {
                  id: "content-checks",
                  version: "1.0.0",
                  format: "native",
                  entrypoint: "/src/plugins/content-checks.ts",
                  capabilities: ["content:write"],
              },
          ],
      }),
	],

  devToolbar: { enabled: false },

  vite: {
    plugins: [tailwindcss()],
  },
});