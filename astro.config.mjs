import cloudflare from "@astrojs/cloudflare";
import { cacheCloudflare } from "@astrojs/cloudflare/cache";
import react from "@astrojs/react";
import { d1, r2 } from "@emdash-cms/cloudflare";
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
  },

  image: {
      layout: "constrained",
      responsiveStyles: true,
	},

  integrations: [
      react(),
      emdash({
          database: d1({ binding: "DB", session: "auto", coalesce: true }),
          storage: r2({ binding: "MEDIA" }),
      }),
	],

  devToolbar: { enabled: false },

  vite: {
    plugins: [tailwindcss()],
  },
});