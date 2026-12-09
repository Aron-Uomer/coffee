import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

import { SiteNav } from "@/components/kit/nav";
import appCss from "@/styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { cafe, navWords } from "@/lib/site";

/*
 * The ordering screens: basket, sign-in, account, an order, the counter.
 *
 * They share the café page's bar and palette but not its shell rules — their
 * height comes from their content, so they are a plain <main class="app-page">
 * rather than a stack of full screens, and they end on a short directory
 * instead of the close.
 */

export function AppShell({ children, width = "72rem" }: { children: ReactNode; width?: string }) {
  return (
    <>
      {/* Only these screens use shadcn, so Tailwind loads with them. React
          hoists this into <head>. */}
      <link rel="stylesheet" href={appCss} precedence="default" />
      <SiteNav />

      <main className="app-page" id="top">
        {/* The wrap keeps the page's lines; the column inside it keeps the
            measure, so a narrow form still starts on the left line. */}
        <div className="wrap">
          <div style={{ maxWidth: width }}>{children}</div>
        </div>
      </main>

      <footer className="footer" style={{ paddingBlock: "48px" }}>
        <div className="wrap">
          <div
            className="footer__legal"
            style={{ display: "flex", flexWrap: "wrap", gap: "16px 32px", alignItems: "baseline" }}
          >
            <span>
              © {new Date().getFullYear()} {cafe.fullName}
            </span>
            {navWords.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.word}
              </Link>
            ))}
            <Link to="/privacy">Privacy</Link>
          </div>
        </div>
      </footer>

      <Toaster />
    </>
  );
}
