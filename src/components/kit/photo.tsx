import type { CSSProperties } from "react";

import type { Frame } from "@/lib/site";

/*
 * .pl-photo: every single in-flow photograph on a place. It keeps its ratio
 * and its column and gets shorter when the screen is short. Square corners,
 * nothing on it, and never a caption under it.
 *
 * A span-3 slot draws a portrait frame 282px wide. Left to object-fit, the
 * browser would pull a 1280px landscape file to fill it, so those slots take
 * the pre-cropped 4:5 sources instead: 330 for a phone, 564 for 282 at 2x.
 */

type Ratio = "4:3" | "1:1" | "4:5";

/** What a span-3 slot is actually drawn at, so the browser picks honestly. */
const GRID_SIZES = "(max-width: 639px) 165px, (max-width: 1023px) 350px, 282px";

export function Photo({
  frame,
  ratio = "4:3",
  span,
  end = false,
  moment,
  cap,
  sizes,
}: {
  frame: Frame;
  ratio?: Ratio;
  /** The grid span class, e.g. "span-6" or "span-3". */
  span: string;
  /** True for a photograph in the right-hand column. */
  end?: boolean;
  /** The dealt moment's id, on the one figure that carries it. */
  moment?: string;
  /** Hold a tall photograph clear of the section's foot (.pl-photo's cap). */
  cap?: string;
  sizes?: string;
}) {
  // A portrait slot takes the pre-cropped 4:5 sources whatever its span: a
  // wide original would be downloaded at three times the pixels it shows.
  const portrait = span.includes("span-3") || ratio === "4:5";
  const inGrid = portrait && Boolean(frame.gridSrc);
  const src = inGrid ? frame.gridSrc! : frame.src;
  const srcSet = inGrid ? frame.gridSrcSet : frame.srcSet;
  const shown =
    sizes ??
    (span.includes("span-3")
      ? GRID_SIZES
      : inGrid
        ? "(max-width: 1023px) 100vw, 564px"
        : "(max-width: 1023px) 100vw, 50vw");

  return (
    <figure
      className={`pl-photo${end ? " pl-photo--end" : ""} ${span}`}
      data-r={ratio}
      {...(cap ? { style: { "--pl-cap": cap } as CSSProperties } : {})}
      {...(moment ? { "data-moment": moment } : {})}
    >
      <img
        src={src}
        {...(srcSet ? { srcSet } : {})}
        sizes={shown}
        width={inGrid ? 564 : frame.width}
        height={inGrid ? 705 : frame.height}
        alt={frame.alt}
        loading="lazy"
        decoding="async"
        style={{ "--pos": frame.pos } as CSSProperties}
      />
    </figure>
  );
}
