import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
 * The phone sheet is opened from React, not from system.js.
 *
 * system.js binds a click handler to `.nav__toggle` once, on load. This bar
 * re-renders whenever the session resolves or the basket count changes, and
 * React replaces the button node when it does — taking the listener with it.
 * That is why the burger worked until you signed in and then stopped. Owning
 * the open state here means it cannot come unbound.
 *
 * The classes are still the kit's, so the sheet looks and animates the same.
 */

export function SiteNav() {
  const count = cartCount(useCart());
  const { user, ready } = useSession();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // The sheet covers the page, so the page behind it must not scroll. The
  // class is the kit's, and it is removed on unmount so a navigation mid-open
  // cannot leave the body locked.
  useEffect(() => {
    document.body.classList.toggle("nav-locked", open);
    return () => document.body.classList.remove("nav-locked");
  }, [open]);

  // Following a link inside the sheet should close it.
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className={`nav nav--split${open ? " is-open" : ""}`}>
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

        <button
          className="nav__toggle"
          type="button"
          aria-expanded={open}
          aria-label={open ? "Close the menu" : "Menu"}
          data-react-toggle=""
          onClick={() => setOpen((was) => !was)}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path
              d={open ? "M4 4l10 10M14 4L4 14" : "M2 5h14M2 13h14"}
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
