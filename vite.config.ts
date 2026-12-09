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

export default defineConfig({
  nitro: { preset },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
