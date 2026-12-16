import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatPrice } from "@/lib/products";
import { getReceipt, orderRef, setPaymentState, type Order } from "@/lib/shop/api/orders";

/*
 * Looking at a receipt and deciding.
 *
 * The image is fetched only when the roastery opens it — order lists carry a
 * flag, never the megabytes. Rejecting asks for a reason, because the buyer
 * sees it and "no" on its own tells them nothing about what to fix.
 */

export function ReceiptReview({
  order,
  onClose,
  onDone,
}: {
  order: Order | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [receipt, setReceipt] = useState<{ dataUrl: string; type: string | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!order) return;
    let cancelled = false;
    setReceipt(null);
    setWhy("");
    setLoading(true);
    void getReceipt(order.id)
      .then((found) => {
        if (!cancelled) setReceipt(found);
      })
      .catch((error: Error) => {
        if (!cancelled) toast.error(error.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [order]);

  async function decide(state: "verified" | "rejected") {
    if (!order || busy) return;
    if (state === "rejected" && why.trim().length === 0) {
      toast.error("Say why, so they know what to send instead.");
      return;
    }
    setBusy(true);
    try {
      await setPaymentState(order.id, state, state === "rejected" ? why.trim() : undefined);
      toast.success(
        state === "verified"
          ? `${orderRef(order.id)} marked paid.`
          : `${orderRef(order.id)}: receipt rejected.`,
      );
      onDone();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That did not go through.");
    } finally {
      setBusy(false);
    }
  }

  const isPdf = receipt?.type === "application/pdf";

  return (
    <Dialog open={order !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[92dvh] max-w-2xl overflow-y-auto border-[var(--p-ink)]/12 bg-[var(--p-bg)] p-6">
        {order && (
          <>
            <DialogTitle className="font-display text-2xl tracking-tight">
              {orderRef(order.id)} · {formatPrice(order.total)}
            </DialogTitle>
            <DialogDescription className="text-sm">
              {order.receiptName ?? "Receipt"}
              {order.receiptAt && ` · sent ${new Date(order.receiptAt).toLocaleString()}`}
            </DialogDescription>

            <div className="rcpt">
              {loading && <p className="admin-note">Fetching the image…</p>}
              {!loading && !receipt && <p className="admin-note">No receipt on this order yet.</p>}
              {receipt &&
                (isPdf ? (
                  <a className="admin-btn" href={receipt.dataUrl} target="_blank" rel="noreferrer">
                    Open the PDF
                  </a>
                ) : (
                  /* A data URL, so no network fetch and nothing to leak. */
                  <img src={receipt.dataUrl} alt={`Receipt for ${orderRef(order.id)}`} />
                ))}
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="rcpt-why">
                If you reject it, say why
              </label>
              <input
                id="rcpt-why"
                className="admin-input"
                value={why}
                maxLength={500}
                placeholder="Amount does not match, image unreadable…"
                onChange={(event) => setWhy(event.target.value)}
              />
            </div>

            <div className="admin-btnrow">
              <button
                type="button"
                className="admin-btn"
                data-kind="primary"
                disabled={busy || !receipt}
                onClick={() => void decide("verified")}
              >
                Mark paid
              </button>
              <button
                type="button"
                className="admin-btn"
                disabled={busy || !receipt}
                onClick={() => void decide("rejected")}
              >
                Reject
              </button>
              <button type="button" className="admin-btn" data-kind="quiet" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
