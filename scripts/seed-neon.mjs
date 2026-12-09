/*
 * Pushes the written catalogue into Neon, and makes the first admin.
 *
 *   node scripts/seed-neon.mjs                      # catalogue only
 *   node scripts/seed-neon.mjs admin@you.com secret # catalogue + an admin
 *
 * The prices have to exist in the database because the `validate_order`
 * trigger prices orders from there — the application never tells Postgres what
 * a bag costs. Re-running is safe: catalogue rows are upserted, and the
 * roastery's own overrides (price, sold_out, hidden) are left alone, so this
 * can be run again after editing products.ts without undoing their work.
 */
import { existsSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

/*
 * Load .env ourselves.
 *
 * Vite reads .env for the app, but this script runs in plain node, which does
 * not — so "DATABASE_URL is not set" was the first thing anyone saw after
 * putting it in the file the README told them to. `process.loadEnvFile` is
 * built in from Node 21.7; an already-exported variable still wins.
 */
if (!process.env.DATABASE_URL && existsSync(".env")) {
  try {
    process.loadEnvFile(".env");
  } catch {
    console.error("Could not read .env — run this from the project root.");
  }
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error(
    [
      "DATABASE_URL is not set.",
      "  - It belongs in .env at the project root, with no VITE_ prefix.",
      "  - Run this from the project root so .env is found.",
      "  - Or pass it directly: node --env-file=.env scripts/seed-neon.mjs",
    ].join("\n"),
  );
  process.exit(1);
}
const sql = neon(url);

/*
 * The catalogue comes from the real module, not from reading the file.
 *
 * The first version of this scraped products.ts with regexes and got it
 * wrong in two ways at once: `single-origin` from the `categories` array was
 * picked up as a coffee (so Yirgacheffe was missed), and the zero-delta grind
 * options matched the bag-size pattern. Seeding that would have priced orders
 * against a catalogue that did not exist. Node 24 strips TypeScript types on
 * import, so the actual exports are available here with no build step.
 */
const { menu, weightOptions, grindOptions } = await import("../src/lib/products.ts");

const products = menu.map((p) => ({ id: p.id, name: p.name, price: p.price }));
const weights = weightOptions.map((w) => ({ id: w.id, label: w.label, delta: w.delta }));
const grinds = grindOptions.map((g) => ({ id: g.id, label: g.label }));

console.log(
  `Seeding ${products.length} coffees, ${weights.length} bag sizes, ${grinds.length} grinds.`,
);

for (const p of products) {
  // Only the written price is refreshed; an override the roastery set stays.
  await sql`
    INSERT INTO catalogue (id, name, listed_price)
    VALUES (${p.id}, ${p.name}, ${p.price})
    ON CONFLICT (id) DO UPDATE
      SET name = EXCLUDED.name, listed_price = EXCLUDED.listed_price, updated_at = now()
  `;
}
for (const w of weights) {
  await sql`
    INSERT INTO weight_options (id, label, delta)
    VALUES (${w.id}, ${w.label}, ${w.delta})
    ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label, delta = EXCLUDED.delta
  `;
}
for (const g of grinds) {
  await sql`
    INSERT INTO grind_options (id, label)
    VALUES (${g.id}, ${g.label})
    ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label
  `;
}
console.log("Catalogue seeded.");

/* ------------------------------------------------------------- the admin */

const [email, password] = process.argv.slice(2);
if (!email) {
  console.log("\nNo admin made. To create one:");
  console.log("  node scripts/seed-neon.mjs you@example.com your-password");
  process.exit(0);
}
if (!password || password.length < 8) {
  console.error("An admin password needs at least 8 characters.");
  process.exit(1);
}

/* The same PBKDF2 the app uses, so a seeded admin can sign in normally. */
const { pbkdf2Sync, randomBytes } = await import("node:crypto");
const salt = randomBytes(16).toString("hex");
const hash = pbkdf2Sync(password, salt, 120_000, 32, "sha256").toString("hex");

const [row] = await sql`
  INSERT INTO users (email, display_name, password_salt, password_hash, is_admin)
  VALUES (${email.toLowerCase()}, ${email.split("@")[0]}, ${salt}, ${hash}, true)
  ON CONFLICT (email) DO UPDATE
    SET is_admin = true, password_salt = EXCLUDED.password_salt, password_hash = EXCLUDED.password_hash
  RETURNING id, email, is_admin
`;
console.log(`\nAdmin ready: ${row.email} (${row.id})`);
console.log("Sign in at /admin/login with that email and password.");
