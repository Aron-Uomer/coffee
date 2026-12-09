// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

/*
 * The deployment target.
 *
 * The bundled default is Cloudflare Workers; this ships to Vercel, which
 * needs its own output layout (`.vercel/output`), so the preset is pinned
 * here rather than being remembered as a build-time flag.
 *
 * `NITRO_PRESET` still wins when it is set, which is what the design and
 * route checks in the README rely on — they run the build as `node-server`
 * so the site can be served from a plain port.
 */
const preset = process.env["NITRO_PRESET"] ?? "vercel";

/*
 * A stamp that changes every build.
 *
 * The kit's files under /assets are not content-hashed — `page.css` is always
 * `page.css` — and Vercel serves that directory `immutable, max-age=31536000`.
 * So a deploy that changed the CSS reached nobody who had already visited.
 * Appending this to those URLs makes each deploy a new resource, which is
 * what the immutable header is actually promising.
 *
 * Vercel's commit SHA when there is one, so a redeploy of the same commit
 * does not needlessly bust it; otherwise the build time.
 */
const buildId = process.env["VERCEL_GIT_COMMIT_SHA"]?.slice(0, 8) ?? String(Date.now());

export default defineConfig({
  nitro: { preset },
  vite: {
    define: { __BUILD_ID__: JSON.stringify(buildId) },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
