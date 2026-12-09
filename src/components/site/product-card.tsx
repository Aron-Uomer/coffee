import { Link } from "@tanstack/react-router";

import { AddToOrder } from "@/components/site/add-to-order";
import { formatPrice, type Product } from "@/lib/products";

/*
 * One coffee in the shop: the bag's picture, where it is from, what it tastes
 * of, the 250g price, and a way into the basket without leaving the grid.
 *
 * A coffee the roastery has marked sold out keeps its card and its page —
 * the harvest comes back — but trades the Add button for the reason why.
 */

export function CoffeeCard({
  product,
  soldOut = false,
  onAdded,
}: {
  product: Product;
  soldOut?: boolean;
  onAdded?: (name: string) => void;
}) {
  return (
    <article className="tile tile--goods span-3" {...(soldOut ? { "data-sold-out": "" } : {})}>
      <Link
        className="tile__media m-zoom"
        to="/coffee/$id"
        params={{ id: product.id }}
        aria-label={`${product.name}, ${product.region}`}
      >
        {product.image && (
          <img
            src={product.image}
            {...(product.imageSrcSet ? { srcSet: product.imageSrcSet } : {})}
            sizes="(max-width: 639px) 45vw, (max-width: 1023px) 45vw, 282px"
            width={564}
            height={705}
            alt={product.name}
            loading="lazy"
            decoding="async"
          />
        )}
      </Link>

      <p className="t-label muted" style={{ marginTop: "16px" }}>
        {product.region} · {product.process}
      </p>

      <div className="tile__head" style={{ marginTop: "4px" }}>
        <p className="tile__name">
          <Link to="/coffee/$id" params={{ id: product.id }}>
            {product.name}
          </Link>
        </p>
        <span className="tile__price" data-assumed>
          {formatPrice(product.price)}
        </span>
      </div>

      <p className="t-small muted" style={{ marginTop: "4px" }}>
        {product.notes.join(" · ")}
      </p>

      {soldOut ? (
        <p className="sold-out-note">Sold out</p>
      ) : (
        <AddToOrder
          product={product}
          className="btn btn--add"
          label="Add to basket"
          {...(onAdded ? { onAdded } : {})}
        />
      )}
    </article>
  );
}
