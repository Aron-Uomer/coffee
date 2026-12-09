import { useEffect, useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cart } from "@/lib/cart";
import {
  defaultChoice,
  formatPrice,
  grindOptions,
  unitPrice,
  weightOptions,
  type Choice,
  type Option,
  type Product,
} from "@/lib/products";

/*
 * The one way a bag reaches the basket.
 *
 * Every coffee is sold by weight and ground to order, so the sheet always
 * asks for both before adding. The price shown is the one the order layer
 * will re-derive from the catalogue at checkout.
 */

function Choose({
  legend,
  options,
  selected,
  onSelect,
}: {
  legend: string;
  options: Option[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <fieldset>
      <legend className="t-label muted mb-2 block">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected === option.id}
            onClick={() => onSelect(option.id)}
            className="opt-pill"
          >
            {option.label}
            {option.delta !== 0 && (
              <span className="ml-1.5 opacity-70">+{formatPrice(option.delta)}</span>
            )}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function AddToOrder({
  product,
  className,
  label = "Add to basket",
  children,
  onAdded,
}: {
  product: Product;
  className?: string;
  label?: string;
  children?: ReactNode;
  onAdded?: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<Choice>(defaultChoice);
  const [qty, setQty] = useState(1);

  /*
   * The shop is server-rendered, so this button exists in the HTML before
   * React has attached anything to it. A click in that window did nothing at
   * all and looked like a broken button — which is what "sometimes it does
   * not work" was. It cannot be made to work before hydration, but it can
   * stop pretending to be ready.
   */
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  function start() {
    setChoice(defaultChoice);
    setQty(1);
    setOpen(true);
  }

  function confirm() {
    cart.add(product.id, choice, qty);
    setOpen(false);
    onAdded?.(product.name);
  }

  const each = unitPrice(product, choice);

  return (
    <>
      <button
        type="button"
        onClick={start}
        disabled={!ready}
        aria-busy={!ready}
        aria-label={`Choose a bag of ${product.name}`}
        className={className ?? "btn btn--secondary"}
      >
        {children ?? label}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto border-[var(--p-ink)]/12 bg-[var(--p-bg)] p-6 sm:p-7">
          <div className="flex items-start gap-4 pr-8">
            {product.image && (
              <img
                src={product.image}
                alt=""
                width={564}
                height={705}
                loading="lazy"
                decoding="async"
                className="hidden h-24 w-20 shrink-0 object-cover sm:block"
              />
            )}
            <div className="min-w-0">
              <DialogTitle className="font-display text-2xl tracking-tight">
                {product.name}
              </DialogTitle>
              <DialogDescription className="mt-1 text-sm">
                {product.region} · {product.process} · {product.roast} roast
              </DialogDescription>
              <p className="mt-2 text-sm">{product.notes.join(" · ")}</p>
            </div>
          </div>

          <div className="mt-5 space-y-5">
            <Choose
              legend="Bag"
              options={weightOptions}
              selected={choice.weight}
              onSelect={(weight) => setChoice((c) => ({ ...c, weight }))}
            />
            <Choose
              legend="Grind"
              options={grindOptions}
              selected={choice.grind}
              onSelect={(grind) => setChoice((c) => ({ ...c, grind }))}
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--p-ink)]/12 pt-5">
            <div className="flex items-center gap-2 border border-[var(--p-ink)]/20 p-1">
              <button
                type="button"
                aria-label="One fewer bag"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="grid size-10 place-items-center hover:bg-[var(--p-surface)]"
              >
                <Minus className="size-4" />
              </button>
              <span className="w-6 text-center font-medium">{qty}</span>
              <button
                type="button"
                aria-label="One more bag"
                onClick={() => setQty((q) => Math.min(99, q + 1))}
                className="grid size-10 place-items-center hover:bg-[var(--p-surface)]"
              >
                <Plus className="size-4" />
              </button>
            </div>
            <p className="text-sm">
              <span data-assumed>{formatPrice(each)}</span> a bag
            </p>
          </div>

          <button type="button" onClick={confirm} className="btn btn--primary mt-4 w-full">
            Add {formatPrice(each * qty)} to basket
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
