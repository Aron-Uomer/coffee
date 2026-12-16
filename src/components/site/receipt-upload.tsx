import { useRef, useState } from "react";
import { Check, Clock, Upload, X } from "lucide-react";
import { toast } from "sonner";

import { formatPrice } from "@/lib/products";
import { canTakeReceipts, uploadReceipt, type Order } from "@/lib/shop/api/orders";

/*
 * Paying for an order.
 *
 * There is no payment integration and this does not pretend to be one. The
 * buyer pays in their own telebirr or banking app, screenshots the
 * confirmation and uploads it here; the roastery looks at the image and marks
 * the order paid.
 *
 * The file is read to a data URL in the browser and posted whole. The server
 * checks the type and the real byte size before storing it — the limit here
 * is a courtesy so somebody picking a 20 MB photo is told before the upload
 * rather than after.
 */

const MAX_BYTES = 3 * 1024 * 1024;
const ACCEPTED = "image/jpeg,image/png,image/webp,application/pdf";

/** Where the money goes. Placeholders until the roastery supplies real ones. */
const PAY_TO = [
  { label: "telebirr", value: "0900 000 000", assumed: true },
  { label: "Account name", value: "Ambra Coffee Roasters", assumed: false },
];

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("That file could not be read."));
    reader.readAsDataURL(file);
  });

export function ReceiptUpload({ order, onUploaded }: { order: Order; onUploaded: () => void }) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  if (!canTakeReceipts) return null;

  async function choose(file: File | undefined) {
    if (!file || busy) return;
    if (file.size > MAX_BYTES) {
      toast.error("That file is over 3 MB. A screenshot is usually well under it.");
      return;
    }
    setBusy(true);
    try {
      await uploadReceipt(order.id, await readAsDataUrl(file), file.name);
      toast.success("Receipt sent. The roastery will check it.");
      onUploaded();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "That upload did not go through.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  /* Paid and confirmed: a quiet line, no controls. */
  if (order.paymentState === "verified") {
    return (
      <div className="pay-box" data-state="verified">
        <p className="pay-box__head">
          <Check className="size-4" aria-hidden="true" />
          Payment confirmed
        </p>
        <p className="pay-box__sub">The roastery has checked your receipt. Nothing more to do.</p>
      </div>
    );
  }

  const waiting = order.paymentState === "submitted";
  const rejected = order.paymentState === "rejected";

  return (
    <div className="pay-box" data-state={order.paymentState}>
      <p className="pay-box__head">
        {waiting ? (
          <>
            <Clock className="size-4" aria-hidden="true" />
            Receipt received — under review
          </>
        ) : rejected ? (
          <>
            <X className="size-4" aria-hidden="true" />
            That receipt was not accepted
          </>
        ) : (
          <>
            <Upload className="size-4" aria-hidden="true" />
            Pay {formatPrice(order.total)} and upload the receipt
          </>
        )}
      </p>

      {rejected && order.paymentNote && <p className="pay-box__why">“{order.paymentNote}”</p>}

      {waiting ? (
        <p className="pay-box__sub">
          We will confirm it shortly. You can upload a different one if you sent the wrong image.
        </p>
      ) : (
        <>
          <p className="pay-box__sub">
            Send the amount by telebirr, then upload the confirmation. Your order is held either way
            — it is not roasted until the payment is checked.
          </p>
          <ul className="pay-box__rows">
            {PAY_TO.map((row) => (
              <li key={row.label}>
                <span>{row.label}</span>
                <span {...(row.assumed ? { "data-assumed": "" } : {})}>{row.value}</span>
              </li>
            ))}
            <li>
              <span>Amount</span>
              <span>{formatPrice(order.total)}</span>
            </li>
          </ul>
        </>
      )}

      <label className="btn btn--primary pay-box__pick">
        <input
          ref={input}
          type="file"
          accept={ACCEPTED}
          disabled={busy}
          onChange={(event) => void choose(event.target.files?.[0])}
          className="sr-only"
        />
        {busy ? "Uploading…" : waiting ? "Upload a different one" : "Choose the receipt"}
      </label>

      <p className="pay-box__fine">JPEG, PNG, WebP or PDF, up to 3 MB.</p>
    </div>
  );
}
