import { z } from "zod";

/*
 * What an order is, independent of where it is kept.
 *
 * The browser-storage backend validates against these schemas on every read,
 * because anything in localStorage can be hand-edited. Firestore records are
 * shaped by security rules on the way in, but the same schemas describe them,
 * so a change to the order shape is one edit rather than two.
 */

export const orderStatuses = ["placed", "roasting", "shipped", "completed", "cancelled"] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export const fulfillments = ["pickup", "delivery"] as const;
export type Fulfillment = (typeof fulfillments)[number];

export const choiceSchema = z.object({
  weight: z.string(),
  grind: z.string(),
});

export const orderItemSchema = z.object({
  productId: z.string().min(1),
  name: z.string().min(1),
  price: z.number().nonnegative(),
  qty: z.number().int().min(1).max(99),
  summary: z.string().optional(),
  choice: choiceSchema.optional(),
});

export const paymentStates = ["awaiting", "submitted", "verified", "rejected"] as const;
export type PaymentState = (typeof paymentStates)[number];

/** What the buyer is told, and what the desk sees in the order book. */
export const paymentLabel: Record<PaymentState, string> = {
  awaiting: "Awaiting payment",
  submitted: "Receipt under review",
  verified: "Paid",
  rejected: "Receipt not accepted",
};

export const orderSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  createdAt: z.string(),
  status: z.enum(orderStatuses),
  fulfillment: z.enum(fulfillments),
  address: z.string().nullable(),
  note: z.string().nullable(),
  items: z.array(orderItemSchema).min(1),
  total: z.number().nonnegative(),
  updates: z.array(z.object({ status: z.enum(orderStatuses), at: z.string() })),
  /* Payment lives apart from the roasting status: an order can be paid and
     not yet roasted, or roasted and still awaiting a receipt. */
  paymentState: z.enum(paymentStates).default("awaiting"),
  hasReceipt: z.boolean().default(false),
  receiptName: z.string().nullable().default(null),
  receiptAt: z.string().nullable().default(null),
  paymentNote: z.string().nullable().default(null),
});

export const ordersSchema = z.array(orderSchema);

export type OrderItem = z.infer<typeof orderItemSchema>;
export type Order = z.infer<typeof orderSchema>;

/* ------------------------------------------------------------- read-only */

/** A short reference a customer can quote on the phone. */
export const orderRef = (id: string) => `#${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;

/** Bags in an order, not lines. */
export const orderCount = (order: Order) => order.items.reduce((sum, item) => sum + item.qty, 0);

export const newestFirst = (a: Order, b: Order) => b.createdAt.localeCompare(a.createdAt);

export const isOpen = (order: Order) =>
  order.status !== "completed" && order.status !== "cancelled";
