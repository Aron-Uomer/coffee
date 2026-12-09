-- Ambra Coffee Roasters — Neon/Postgres schema.
--
-- Plain Postgres: no Supabase `auth` schema, no `auth.uid()`, no RLS roles.
-- The earlier migrations in ../migrations/ were written for Supabase and do
-- not run here. Access control lives in the server functions that hold the
-- connection string; nothing else can reach this database.
--
-- Run once against a fresh Neon branch:
--   psql "$DATABASE_URL" -f drizzle/neon/0000_init.sql

CREATE EXTENSION IF NOT EXISTS pgcrypto;

/* ------------------------------------------------------------------ people */

CREATE TABLE IF NOT EXISTS users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email          text NOT NULL UNIQUE,
  display_name   text NOT NULL DEFAULT '',
  phone          text NOT NULL DEFAULT '',
  address        text NOT NULL DEFAULT '',
  password_salt  text NOT NULL,
  password_hash  text NOT NULL,
  is_admin       boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS users_email_idx ON users (email);

CREATE TABLE IF NOT EXISTS sessions (
  token      text PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);

CREATE TABLE IF NOT EXISTS resets (
  token      text PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

/* --------------------------------------------------------------- catalogue */

-- `listed_price` mirrors products.ts so the database can price an order
-- without being told what anything costs. `price` is the roastery's override.
CREATE TABLE IF NOT EXISTS catalogue (
  id           text PRIMARY KEY,
  name         text NOT NULL DEFAULT '',
  listed_price numeric(10,2) NOT NULL CHECK (listed_price > 0),
  price        numeric(10,2) CHECK (price IS NULL OR price > 0),
  sold_out     boolean NOT NULL DEFAULT false,
  hidden       boolean NOT NULL DEFAULT false,
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- What a bag of a given weight adds. Kept in the database for the same reason
-- the prices are: the trigger below must not take the client's word for it.
CREATE TABLE IF NOT EXISTS weight_options (
  id    text PRIMARY KEY,
  label text NOT NULL,
  delta numeric(10,2) NOT NULL CHECK (delta >= 0)
);

CREATE TABLE IF NOT EXISTS grind_options (
  id    text PRIMARY KEY,
  label text NOT NULL
);

/* ------------------------------------------------------------------ orders */

CREATE TABLE IF NOT EXISTS orders (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  items       jsonb NOT NULL,
  total       numeric(10,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  status      text NOT NULL DEFAULT 'placed'
              CHECK (status IN ('placed','roasting','shipped','completed','cancelled')),
  fulfillment text NOT NULL DEFAULT 'pickup' CHECK (fulfillment IN ('pickup','delivery')),
  address     text,
  note        text,
  updates     jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status, created_at);

/*
 * The price check, in the database.
 *
 * Every backend before this one re-priced the basket in the browser, which
 * made it a correctness check against a stale basket and nothing more — a
 * hostile client could post whatever total it liked. Here the trigger throws
 * away the total and the prices it was sent, looks each line up in
 * `catalogue` and `weight_options`, and writes back what the shop actually
 * charges. There is no way to place an order at a price of your choosing,
 * because the application never gets a say.
 *
 * It also enforces what can be bought: a hidden or sold-out coffee is
 * refused here, not merely hidden in the grid.
 */
CREATE OR REPLACE FUNCTION validate_order() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  entry  jsonb;
  coffee catalogue%ROWTYPE;
  weight weight_options%ROWTYPE;
  grind  grind_options%ROWTYPE;
  qty    integer;
  unit   numeric(10,2);
  clean  jsonb := '[]'::jsonb;
  amount numeric(10,2) := 0;
BEGIN
  IF jsonb_typeof(NEW.items) <> 'array'
     OR jsonb_array_length(NEW.items) = 0
     OR jsonb_array_length(NEW.items) > 50 THEN
    RAISE EXCEPTION 'Your basket is empty.';
  END IF;

  IF NEW.status <> 'placed' THEN
    RAISE EXCEPTION 'Orders start as placed.';
  END IF;

  IF NEW.fulfillment = 'delivery'
     AND length(trim(coalesce(NEW.address, ''))) = 0 THEN
    RAISE EXCEPTION 'Add a delivery address.';
  END IF;

  IF length(coalesce(NEW.address, '')) > 1000
     OR length(coalesce(NEW.note, '')) > 2000 THEN
    RAISE EXCEPTION 'Order details too long.';
  END IF;

  FOR entry IN SELECT value FROM jsonb_array_elements(NEW.items) LOOP
    SELECT * INTO coffee FROM catalogue WHERE id = entry->>'productId';
    IF NOT FOUND THEN
      RAISE EXCEPTION 'We no longer sell "%".', entry->>'productId';
    END IF;
    IF coffee.hidden THEN
      RAISE EXCEPTION 'We no longer sell that coffee.';
    END IF;
    IF coffee.sold_out THEN
      RAISE EXCEPTION 'One of those coffees is sold out.';
    END IF;

    SELECT * INTO weight FROM weight_options WHERE id = coalesce(entry->>'weight', '250g');
    IF NOT FOUND THEN
      RAISE EXCEPTION 'We do not do that bag size.';
    END IF;

    SELECT * INTO grind FROM grind_options WHERE id = coalesce(entry->>'grind', 'whole');
    IF NOT FOUND THEN
      RAISE EXCEPTION 'We do not grind it that way.';
    END IF;

    IF (entry->>'qty') IS NULL OR (entry->>'qty') !~ '^[0-9]+$' THEN
      RAISE EXCEPTION 'Invalid quantity.';
    END IF;
    qty := (entry->>'qty')::integer;
    IF qty < 1 OR qty > 99 THEN
      RAISE EXCEPTION 'Please choose between 1 and 99 bags.';
    END IF;

    -- The override if there is one, otherwise the written price. Never the
    -- number the client sent.
    unit := coalesce(coffee.price, coffee.listed_price) + weight.delta;

    clean := clean || jsonb_build_array(jsonb_build_object(
      'productId', coffee.id,
      'name',      coffee.name,
      'price',     unit,
      'qty',       qty,
      'summary',   weight.label || ' · ' || grind.label,
      'choice',    jsonb_build_object('weight', weight.id, 'grind', grind.id)
    ));
    amount := amount + unit * qty;
  END LOOP;

  NEW.items      := clean;
  NEW.total      := amount;
  NEW.created_at := now();
  NEW.updated_at := now();
  NEW.updates    := jsonb_build_array(
                      jsonb_build_object('status','placed','at', to_char(now() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"')));
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS orders_validate ON orders;
CREATE TRIGGER orders_validate
  BEFORE INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION validate_order();

/* ------------------------------------------------------------------- inbox */

CREATE TABLE IF NOT EXISTS messages (
  id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name    text NOT NULL,
  email   text NOT NULL,
  subject text NOT NULL DEFAULT '',
  message text NOT NULL CHECK (length(message) BETWEEN 1 AND 4000),
  sent_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subscribers (
  email     text PRIMARY KEY,
  joined_at timestamptz NOT NULL DEFAULT now()
);
