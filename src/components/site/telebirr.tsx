import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Smartphone } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatPrice } from "@/lib/products";

/*
 * A telebirr payment, simulated.
 *
 * NOTHING IS CHARGED. There is no telebirr integration behind this: no API
 * call leaves the browser, no money moves, and the order is written exactly
 * as it was before. It exists to show what the flow would look like, and it
 * says so on every screen so nobody — customer or reviewer — mistakes it for
 * a real payment.
 *
 * The shape follows the real thing: you give a phone number, telebirr pushes
 * a prompt to that handset, you approve it there, and the merchant gets a
 * transaction reference back.
 */

type Stage = "number" | "sending" | "waiting" | "done";

/** Ethiopian mobile numbers: 09… or 07… locally, or +251 9… / +251 7…. */
const looksLikeEthiopianMobile = (value: string) => {
  const digits = value.replace(/[\s-]/g, "");
  return /^(?:\+?251|0)(?:9|7)\d{8}$/.test(digits);
};

/** What telebirr would send back. Random, and labelled as not real. */
const fakeReference = () =>
  `SIM${Date.now().toString(36).toUpperCase().slice(-6)}${Math.floor(Math.random() * 900 + 100)}`;

export function TelebirrDialog({
  open,
  amount,
  onCancel,
  onPaid,
}: {
  open: boolean;
  amount: number;
  onCancel: () => void;
  onPaid: (reference: string) => void;
}) {
  const [stage, setStage] = useState<Stage>("number");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Start fresh each time it opens, and never leave a timer running behind it.
  useEffect(() => {
    if (open) {
      setStage("number");
      setError(null);
      setReference("");
    }
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [open]);

  const after = (ms: number, run: () => void) => {
    timers.current.push(setTimeout(run, ms));
  };

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!looksLikeEthiopianMobile(phone)) {
      setError("Enter the telebirr number as 09… or +2519….");
      return;
    }
    setError(null);
    setStage("sending");

    // The two pauses are the point: a real push takes a moment to arrive and
    // a moment more for somebody to approve it on the handset.
    after(1100, () => setStage("waiting"));
    after(3400, () => {
      const ref = fakeReference();
      setReference(ref);
      setStage("done");
      after(900, () => onPaid(ref));
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="max-w-sm border-[var(--p-ink)]/12 bg-[var(--p-bg)] p-6">
        <div className="flex items-center gap-3">
          <span className="tb-mark" aria-hidden="true">
            <Smartphone className="size-4" />
          </span>
          <div className="min-w-0">
            <DialogTitle className="font-display text-xl tracking-tight">telebirr</DialogTitle>
            <DialogDescription className="text-sm">
              {formatPrice(amount)} to Ambra Coffee Roasters
            </DialogDescription>
          </div>
        </div>

        <p className="tb-sim" role="note">
          Demonstration only — no payment is taken and no money moves.
        </p>

        {stage === "number" && (
          <form onSubmit={submit} className="mt-1 grid gap-3">
            <div className="tb-field">
              <label className="tb-label" htmlFor="tb-phone">
                telebirr number
              </label>
              <input
                id="tb-phone"
                className="tb-input"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="09xx xxx xxx"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "tb-error" : undefined}
              />
            </div>
            {error && (
              <p id="tb-error" className="tb-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn btn--primary w-full">
              Send the request
            </button>
            <button type="button" className="link mx-auto" onClick={onCancel}>
              Pay on collection instead
            </button>
          </form>
        )}

        {(stage === "sending" || stage === "waiting") && (
          <div className="tb-state" role="status" aria-live="polite">
            <Loader2 className="size-6 animate-spin" aria-hidden="true" />
            <p className="tb-state__head">
              {stage === "sending" ? "Sending the request…" : "Waiting for you to approve"}
            </p>
            <p className="tb-state__sub">
              {stage === "sending"
                ? `Asking telebirr to prompt ${phone}`
                : "Open telebirr on your phone and confirm with your PIN."}
            </p>
            <button type="button" className="link" onClick={onCancel}>
              Cancel
            </button>
          </div>
        )}

        {stage === "done" && (
          <div className="tb-state" role="status" aria-live="polite">
            <span className="tb-tick" aria-hidden="true">
              <Check className="size-5" />
            </span>
            <p className="tb-state__head">Approved</p>
            <p className="tb-state__sub">
              {formatPrice(amount)} · reference {reference}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
