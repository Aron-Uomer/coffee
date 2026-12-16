-- Payment by uploaded receipt.
--
-- The buyer pays by telebirr (or bank transfer) in their own app, screenshots
-- the confirmation and uploads it here; the roastery looks at it and marks the
-- order paid. No payment integration, and nothing pretends to be one.
--
-- The image goes in the row as base64 text. That is not what you would do with
-- real traffic — object storage and a URL would be — but this is a school
-- project with a handful of uploads, and keeping it in Postgres means there is
-- no bucket, no signing and no second place for data to leak from.

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payment_state text NOT NULL DEFAULT 'awaiting'
    CHECK (payment_state IN ('awaiting', 'submitted', 'verified', 'rejected')),
  ADD COLUMN IF NOT EXISTS receipt_data  text,
  ADD COLUMN IF NOT EXISTS receipt_type  text,
  ADD COLUMN IF NOT EXISTS receipt_name  text,
  ADD COLUMN IF NOT EXISTS receipt_at    timestamptz,
  -- Why the roastery rejected it, so the buyer can fix it and try again.
  ADD COLUMN IF NOT EXISTS payment_note  text;

-- The desk lists orders waiting on a receipt check.
CREATE INDEX IF NOT EXISTS orders_payment_idx ON orders (payment_state, created_at);
