import { stepsFor } from "@/lib/order-status";

/*
 * Where an order has got to.
 *
 * Built from real classes in page.css rather than Tailwind utilities. The
 * kit's system.css is unlayered, so its `ol`/`li` rules beat anything layered
 * no matter how specific — which is what pushed the step numbers off centre
 * inside their circles.
 *
 * The rail sits behind the circles on purpose: it runs from the middle of the
 * first to the middle of the last, so without that the filled rail painted
 * over the step it had just reached.
 */

export function OrderTracker({ step, fulfillment }: { step: number; fulfillment: string }) {
  const steps = stepsFor(fulfillment);
  const last = Math.max(1, steps.length - 1);
  // The rail spans centre-to-centre, so progress is a share of that span.
  const filled = `${Math.min(1, Math.max(0, step / last)) * 100}%`;

  return (
    <ol className="track" style={{ "--track-steps": steps.length } as React.CSSProperties}>
      <span className="track__rail" aria-hidden="true">
        <span className="track__fill" style={{ width: filled }} />
      </span>

      {steps.map((label, i) => (
        <li className="track__step" key={label} data-done={i <= step ? "" : undefined}>
          <span className="track__dot">{i + 1}</span>
          <span className="track__label">{label}</span>
        </li>
      ))}
    </ol>
  );
}
