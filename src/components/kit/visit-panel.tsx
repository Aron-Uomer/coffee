import { Link } from "@tanstack/react-router";

import { cafe, hours } from "@/lib/site";

/*
 * The visit panel: where, the week's hours, and at most two rows under them.
 *
 * The brief gives a town and no street, so there is no map link and no
 * directions button — a search for a whole city shows nobody the door. The
 * hours are assumed, which is why the `dl` carries `data-assumed` and no
 * open-now line is rendered: system.js never fills one from assumed hours.
 */

export function VisitPanel({
  link,
  rows = [
    ["Collecting", "Order online, pick it up at the door"],
    ["Paying", "Card or cash, when you collect"],
  ],
}: {
  link?: { label: string; to: string };
  rows?: [string, string][];
}) {
  return (
    <div className="visit visit--card span-6">
      <div className="visit__cols">
        <div className="visit__col stack-4">
          <p className="t-label muted">Where</p>
          <address className="visit__address">{cafe.town}</address>
        </div>
        <div className="visit__col">
          <p className="t-label muted">Hours</p>
          <dl className="hours" data-assumed>
            {hours.map((row) => (
              <div key={row.days} style={{ display: "contents" }}>
                <dt>{row.days}</dt>
                <dd>{row.time}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <ul className="visit__rows">
        {rows.map(([name, value]) => (
          <li key={name}>
            <span>{name}</span>
            <span>{value}</span>
          </li>
        ))}
      </ul>

      {link && (
        <p>
          <Link className="link" to={link.to}>
            {link.label}
          </Link>
        </p>
      )}
    </div>
  );
}
