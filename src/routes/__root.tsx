import { SessionProvider } from "@/hooks/use-session";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { reportLovableError } from "../lib/lovable-error-reporting";

/*
 * The shell.
 *
 * The design kit in /assets owns the page: system.css, its hover layer, the
 * hero's entrance and the one dealt moment. Its stylesheets load after the
 * app's own so they win, and the brand block below is the palette start.mjs
 * printed from the café's colours.
 *
 * The body holds only the header, main, the footer and the phone bar — the
 * kit's shell rule — so nothing is wrapped in a layout div here.
 */

const title = "Ambra Coffee Roasters: Ethiopian coffee, roasted in Addis Ababa";
const description =
  "An Addis Ababa roastery buying green coffee from six Ethiopian regions. Single origins and blends by the bag, roasted to order and posted the next working day.";

function NotFoundComponent() {
  return (
    <main className="app-page" id="top">
      <div className="wrap">
        <h1>We do not have that page</h1>
        <p style={{ marginTop: "16px", maxWidth: "48ch" }}>
          The link may be old, or the coffee may no longer be one we roast.
        </p>
        <div className="btn-row" style={{ marginTop: "32px" }}>
          <a className="btn btn--primary" href="/coffee">
            See the coffee
          </a>
          <a className="btn btn--secondary" href="/">
            Back to the shop
          </a>
        </div>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <main className="app-page" id="top">
      <div className="wrap">
        <h1>This page did not load</h1>
        <p style={{ marginTop: "16px", maxWidth: "48ch" }}>
          Something went wrong at our end. Try again, or go back to the shop.
        </p>
        <div className="btn-row" style={{ marginTop: "32px" }}>
          <button
            className="btn btn--primary"
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
          >
            Try again
          </button>
          <a className="btn btn--secondary" href="/">
            Back to the shop
          </a>
        </div>
      </div>
    </main>
  );
}

/*
 * Cache-busting for the kit's assets.
 *
 * Everything under /assets is served with `immutable, max-age=31536000`, and
 * these files are not content-hashed — `page.css` is always `page.css`. So a
 * deploy that changed the CSS reached nobody: browsers and the CDN kept the
 * copy they already had, and the hosted site rendered an unstyled order
 * tracker while localhost looked correct.
 *
 * `__BUILD_ID__` is replaced at build time (see vite.config.ts), so each
 * deploy asks for a different URL and the immutable caching becomes true
 * instead of a trap.
 */
declare const __BUILD_ID__: string;
const v = (path: string) => `${path}?v=${__BUILD_ID__}`;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title },
      { name: "description", content: description },
      { name: "site-kind", content: "other" },
      { name: "page-type", content: "place" },
      { name: "page-kind", content: "place" },
      { name: "theme-color", content: "#f7f2e9" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: title },
      {
        property: "og:description",
        content:
          "Ethiopian single origins and blends, roasted to order in Addis Ababa and posted the next working day.",
      },
      { property: "og:image", content: "/assets/img/photo-room.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,400..600&family=Figtree:wght@400..600&display=swap",
      },
      // The kit owns the page. Tailwind is not loaded here: only the ordering
      // screens use it, and AppShell brings it with them (68 KiB the café
      // page would never touch). ui/cards.css likewise: nothing uses .card.
      { rel: "stylesheet", href: v("/assets/system.css") },
      { rel: "stylesheet", href: v("/assets/motion/motion.css") },
      { rel: "stylesheet", href: v("/assets/layout/layout.css") },
      { rel: "stylesheet", href: v("/assets/moments/picture-develops/moment.css") },
      { rel: "stylesheet", href: v("/assets/moments/photo-chapters/moment.css") },
      { rel: "stylesheet", href: v("/assets/moments/word-highlight/moment.css") },
      // After layout.css, which resets --ly-scale.
      { rel: "stylesheet", href: v("/assets/brand.css") },
      { rel: "stylesheet", href: v("/assets/page.css") },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "modulepreload", href: v("/assets/moments/moments.js") },
      { rel: "modulepreload", href: v("/assets/moments/lib.js") },
      { rel: "modulepreload", href: v("/assets/moments/picture-develops/moment.js") },
      { rel: "modulepreload", href: v("/assets/moments/photo-chapters/moment.js") },
    ],
    // Only the paint guard goes in the head. The kit's three enhancement
    // modules are loaded after hydration (useKit below): they rewrite the nav
    // and the hero in place, and a module in the head wins the race against
    // React, which then finds a DOM it did not render.
    scripts: [{ src: v("/assets/guards.js") }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    // The entrance and moment guards below stamp classes on <html> before
    // React hydrates, and system.js stamps attributes on <body>: both are
    // meant to differ from the server's markup.
    <html
      lang="en"
      data-type="place"
      data-radius="soft"
      data-buttons="arrow"
      data-motion=""
      suppressHydrationWarning
    >
      <head>
        <HeadContent />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/*
 * The kit's progressive-enhancement layer: the nav sheet and panels, the
 * hover and press layer, the hero's entrance, the dealt moment.
 *
 * It is loaded once, after hydration. Each module reads the DOM and rewrites
 * parts of it (the nav gains its expand buttons, the h1 its word masks), so
 * it has to run after React owns the tree, not before it. The page is whole
 * and readable without any of it.
 */
const KIT_MODULES = [
  "/assets/system.js",
  "/assets/motion/motion.js",
  "/assets/layout/layout.js",
].map(v);

function useKit() {
  useEffect(() => {
    // Real <script type="module"> tags, not import(): these are static files
    // in /public, and Vite would try to resolve an import() through its own
    // module graph. `async = false` keeps them in order.
    for (const src of KIT_MODULES) {
      if (document.querySelector(`script[data-kit="${src}"]`)) continue;
      const tag = document.createElement("script");
      tag.type = "module";
      tag.src = src;
      tag.async = false;
      tag.dataset["kit"] = src;
      tag.addEventListener("error", () => console.error(`[kit] ${src} did not load`));
      document.body.appendChild(tag);
    }
  }, []);
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useKit();

  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
      </SessionProvider>
    </QueryClientProvider>
  );
}
