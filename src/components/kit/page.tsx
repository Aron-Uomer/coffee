import type { CSSProperties, ReactNode } from "react";
import { Link } from "@tanstack/react-router";

import { SiteNav } from "@/components/kit/nav";
import { SiteFooter } from "@/components/kit/footer";
import { cafe, room, type Frame } from "@/lib/site";

/*
 * The shell every café page shares: body holds only header.nav, main,
 * footer.closing and nav.actionbar, which is the kit's shell rule.
 */

export function KitPage({
  children,
  close,
}: {
  children: ReactNode;
  close?: { heading?: string; line?: string };
}) {
  return (
    <>
      <SiteNav />
      <main id="top">{children}</main>
      <SiteFooter {...close} />
      <nav className="actionbar" aria-label="Quick actions">
        <Link className="btn btn--primary" to={cafe.mainActionHref}>
          {cafe.mainAction}
        </Link>
      </nav>
    </>
  );
}

/*
 * The place hero, never dealt: one still full-bleed photograph under the
 * header with nothing on it, the words on the ground below. It enters once on
 * load; no moment lives in a hero.
 *
 * Every page opens on one, each with a different subject.
 */
export function PlaceHero({
  frame,
  title,
  lead,
  action,
}: {
  /** `room` carries a 4:5 phone crop of its own; a library frame does not. */
  frame: Frame | typeof room;
  title: string;
  lead: ReactNode;
  action?: { label: string; to: string };
}) {
  const phone = "phone" in frame ? frame.phone : undefined;
  const act = action ?? { label: cafe.mainAction, to: cafe.mainActionHref };

  return (
    <section className="hero hero--place" data-enter aria-labelledby="hero-h">
      {/* The picture is the layer, out of the flow beside the .wrap: the class
          and data-phone-fill belong on it, not on the img (layout.css). */}
      <picture
        className="hero__bg"
        data-phone-fill=""
        style={{ "--ly-pos": frame.pos } as CSSProperties}
      >
        {phone && <source media="(max-width: 639px)" srcSet={phone} width={780} height={975} />}
        <img
          src={frame.src}
          {...("srcSet" in frame && frame.srcSet ? { srcSet: frame.srcSet } : {})}
          sizes="100vw"
          alt={frame.alt}
          width={frame.width}
          height={frame.height}
          fetchPriority="high"
        />
      </picture>
      <div className="wrap">
        <div className="hero-text">
          <div className="hero__text">
            <h1 id="hero-h">{title}</h1>
            <p className="hero__lead">{lead}</p>
            <div className="btn-row">
              <Link className="btn btn--primary" to={act.to}>
                {act.label}
                <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                  <path className="m-arrow__stem" d="M1 6h8" />
                  <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A head row: the h2 and its line on the left line, one link at the right. */
export function Head({
  id,
  title,
  children,
  link,
}: {
  id: string;
  title: string;
  children?: ReactNode;
  link?: { label: string; to: string };
}) {
  return (
    <div className="section-head section-head--split">
      <div>
        <h2 id={id}>{title}</h2>
        {children && <p>{children}</p>}
      </div>
      {link && (
        <Link className="link" to={link.to}>
          {link.label}
        </Link>
      )}
    </div>
  );
}
