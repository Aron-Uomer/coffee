import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import appCss from "@/styles.css?url";
import { adminCss } from "@/lib/asset-version";
import {
  adminSignIn,
  canCreateFirstAdmin,
  createFirstAdmin,
  currentAdmin,
  hasAdmin,
} from "@/lib/shop/api/admin";
import { usingNeon } from "@/lib/shop/api/backend";

/*
 * The way in to the roastery desk.
 *
 * Its own page and its own credential: a customer signing in at /auth is not
 * an admin, and there is no link to here from the shop.
 *
 * Where an admin comes from depends on the backend, and this page asks
 * rather than assuming:
 *
 *   browser storage  a browser with no admin yet gets a setup form, and the
 *                    first person to arrive claims the account — deliberately
 *                    not a password shipped in the bundle for all to read
 *   Neon             a user row with is_admin set, made by the seed script,
 *                    so there is nothing to offer and no form to show
 */

export const Route = createFileRoute("/admin/login")({
  // The accounts live in browser storage, so there is nothing to render on
  // the server and no point flashing the wrong form.
  ssr: false,
  head: () => ({
    meta: [{ title: "Roastery desk — Ambra" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const router = useRouter();
  const [setup, setSetup] = useState(false);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Both answers come from the backend: already-an-admin is a server call
    // on Neon, and whether a setup form makes sense depends on which backend
    // is behind us at all.
    void (async () => {
      if (await currentAdmin()) {
        if (!cancelled) void router.navigate({ to: "/admin" });
        return;
      }
      const setupPossible = canCreateFirstAdmin && !(await hasAdmin());
      if (cancelled) return;
      setSetup(setupPossible);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (setup) await createFirstAdmin({ name, email, password });
      else await adminSignIn({ email, password });
      await router.navigate({ to: "/admin" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not work.");
      setBusy(false);
    }
  }

  return (
    <>
      <link rel="stylesheet" href={appCss} precedence="default" />
      <link rel="stylesheet" href={adminCss} precedence="default" />

      <main className="admin-gate" id="top">
        <div className="admin-gate__card">
          <div>
            <h1 className="admin-gate__title">
              {setup ? "Set up the roastery desk" : "Roastery desk"}
            </h1>
            <p className="admin-gate__sub">
              {setup
                ? "No admin account exists in this browser yet. Make one and it is the only way back in."
                : "Staff only. This is not the customer sign-in."}
            </p>
          </div>

          {/* Nothing renders until we know which form this is, so the setup
              form never flashes over a browser that already has an admin. */}
          {ready && (
            <form onSubmit={submit} style={{ display: "grid", gap: "14px" }}>
              {error && (
                <p className="admin-error" role="alert">
                  {error}
                </p>
              )}

              {setup && (
                <div className="admin-field">
                  <label className="admin-label" htmlFor="admin-name">
                    Your name
                  </label>
                  <input
                    id="admin-name"
                    className="admin-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>
              )}

              <div className="admin-field">
                <label className="admin-label" htmlFor="admin-email">
                  Email
                </label>
                <input
                  id="admin-email"
                  className="admin-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>

              <div className="admin-field">
                <label className="admin-label" htmlFor="admin-password">
                  Password
                </label>
                <input
                  id="admin-password"
                  className="admin-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={setup ? "new-password" : "current-password"}
                  required
                />
                {setup && <p className="admin-note">At least 8 characters.</p>}
              </div>

              <button
                type="submit"
                className="admin-btn"
                data-kind="primary"
                disabled={busy}
                style={{ minHeight: "44px" }}
              >
                {busy ? "One moment…" : setup ? "Create the account" : "Sign in"}
              </button>
            </form>
          )}

          {/* Say the true thing about whichever backend is behind us.
              Claiming "this is not security" on Neon would be false — the
              server checks `is_admin` on every call — and dropping the
              warning on browser storage would be worse. */}
          <p className="admin-gate__truth">
            {usingNeon
              ? "Signing in here uses the same account system as the shop. Being a customer is not enough: the server checks the roastery flag on your account for every request, and nothing on this page can set it."
              : "Ambra has no server on this build: orders and accounts live in this browser, so this gate is a convenience, not security. Anyone with the device can read the same records."}{" "}
            <Link to="/">Back to the shop</Link>
          </p>
        </div>
      </main>
    </>
  );
}
