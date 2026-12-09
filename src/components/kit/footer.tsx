import { Link } from "@tanstack/react-router";

import { cafe, credits, creditsLine, hours, navWords } from "@/lib/site";

/*
 * footer.closing: the close and the directory in one last screen.
 *
 * Row 1 is the dealt `close-word` — the h2 and the button, then the name
 * across the .wrap — which is also the site's one display-type moment, so the
 * directory below never repeats the name set wide.
 *
 * Row 2 is `footer-columns`. No address beyond the town, no phone, no printed
 * email or handle, and `.socials` stays empty: the brief gives none of them.
 */

export function SiteFooter({
  heading = "Coffee, roasted to order",
  line = "Posted the next working day, or set aside to collect at the roastery.",
}: {
  heading?: string;
  line?: string;
}) {
  return (
    <footer className="footer closing" id="contact" aria-labelledby="close-h">
      <div className="wrap">
        <div className="closing__cta close--word">
          <div className="section-head--split">
            <div>
              <h2 id="close-h">{heading}</h2>
              <p className="t-lead">{line}</p>
            </div>
            <Link className="btn btn--primary" to={cafe.mainActionHref}>
              {cafe.mainAction}
              <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                <path className="m-arrow__stem" d="M1 6h8" />
                <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
              </svg>
            </Link>
          </div>
        </div>
        <p className="close__word" aria-hidden="true">
          {cafe.name}
        </p>
        <div className="closing__links">
          <div className="grid">
            <div className="span-3 stack-4">
              <Link className="nav__logo" to="/">
                <span className="mark" data-mark="petal" aria-hidden="true" />
                {cafe.name}
              </Link>
              <p className="footer__lede">
                Ethiopian coffee, bought green and roasted to order in {cafe.town}.
              </p>
            </div>

            <div className="span-3 footer__col">
              <h3>Visit</h3>
              <ul>
                <li>
                  <Link to="/visit">Where we are</Link>
                </li>
                <li>
                  <Link to="/roastery">The roastery</Link>
                </li>
              </ul>
            </div>

            <div className="span-3 footer__col">
              <h3>Hours</h3>
              <dl className="hours" data-assumed>
                {hours.map((row) => (
                  <div key={row.days} style={{ display: "contents" }}>
                    <dt>{row.days}</dt>
                    <dd>{row.time}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="span-3 footer__col">
              <h3>Order</h3>
              <ul>
                {navWords
                  .filter((item) => item.word !== "Visit" && item.word !== "Roastery")
                  .map((item) => (
                    <li key={item.to}>
                      <Link to={item.to}>{item.word}</Link>
                    </li>
                  ))}
                <li>
                  <Link to="/cart">Basket</Link>
                </li>
                <li>
                  <Link to="/account">Account</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer__legal">
            <span>
              © {new Date().getFullYear()} {cafe.fullName} &nbsp;
              <Link to="/privacy">Privacy</Link>
            </span>
            <div className="socials" />
            <details className="credits">
              <summary>{creditsLine}</summary>
              <p>{credits.join(" ")}</p>
            </details>
          </div>
        </div>
      </div>
    </footer>
  );
}
