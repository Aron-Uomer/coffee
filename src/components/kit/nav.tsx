import { Link, useLocation } from "@tanstack/react-router";
import { ShoppingBag, UserRound } from "lucide-react";

import { cartCount, useCart } from "@/lib/cart";
import { useSession } from "@/hooks/use-session";
import { cafe, navWords } from "@/lib/site";

/*
 * header.nav, dealt `nav-split`: the words left, the name in the middle, the
 * actions right. One fixed opaque bar, the same at every scroll depth.
 *
 * The right-hand side is the shop's: the basket with its count, and then
 * either Sign in / Sign up or, once signed in, the account. The session is
 * read in an effect, so until it is known the bar shows neither rather than
 * flashing the wrong one.
 *
 * system.js turns the bar into a full-screen sheet on a phone and moves the
 * primary button into it; add no script for either.
 */

export function SiteNav() {
  const count = cartCount(useCart());
  const { user, ready } = useSession();
  const { pathname } = useLocation();

  return (
    <header className="nav nav--split">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">
          Skip to content
        </a>

        <Link className="nav__logo" to="/">
          <span className="mark" data-mark="petal" aria-hidden="true" />
          {cafe.name}
        </Link>

        <nav className="nav__links" aria-label="Main">
          {navWords.map((item) => (
            <div className="nav__item" key={item.to}>
              <Link
                className="nav__link"
                to={item.to}
                {...(pathname === item.to || pathname.startsWith(`${item.to}/`)
                  ? { "aria-current": "page" as const }
                  : {})}
              >
                {item.word}
              </Link>
            </div>
          ))}
        </nav>

        <div className="nav__actions">
          <Link className="nav__link" to="/cart">
            <ShoppingBag className="size-4" aria-hidden="true" />
            Basket{count > 0 ? ` (${count})` : ""}
          </Link>

          {ready && !user && (
            <>
              <Link className="nav__link" to="/auth" search={{ mode: "signin" }}>
                Sign in
              </Link>
              <Link className="btn btn--primary" to="/auth" search={{ mode: "signup" }}>
                Sign up
              </Link>
            </>
          )}

          {ready && user && (
            <Link className="btn btn--primary" to="/account">
              <UserRound className="size-4" aria-hidden="true" />
              Profile
            </Link>
          )}
        </div>

        <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path
              d="M2 5h14M2 13h14"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </header>
  );
}
