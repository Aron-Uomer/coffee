import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/kit/app-shell";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { completePasswordReset, recoveryIsOpen } from "@/lib/shop/api/auth";

type Search = { token?: string };

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): Search =>
    typeof s["token"] === "string" && s["token"].length > 0 ? { token: s["token"] } : {},
  head: () => ({
    meta: [
      { title: "Reset password | Ambra Coffee" },
      { name: "description", content: "Choose a new password for your Ambra Coffee account." },
      { property: "og:title", content: "Reset password | Ambra Coffee" },
      {
        property: "og:description",
        content: "Choose a new password for your Ambra Coffee account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPage,
});

function ResetPage() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [open, setOpen] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setOpen(Boolean(token) && recoveryIsOpen(token as string));
  }, [token]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!token || !open || busy) return;
    setBusy(true);
    try {
      await completePasswordReset(token, password);
      toast.success("Password updated");
      await navigate({ to: "/account", replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update your password");
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell width="34rem">
      <form onSubmit={submit} className="w-full max-w-md space-y-4">
        <h1 className="font-display text-4xl text-foreground">New password</h1>
        {open === false && (
          <p className="text-sm text-muted-foreground">
            This reset link has been used already or has expired.{" "}
            <Link
              to="/auth"
              className="font-bold text-terracotta-deep underline underline-offset-4"
            >
              Request a new one
            </Link>
            .
          </p>
        )}
        <label
          htmlFor="new-password"
          className="block text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground"
        >
          New password
        </label>
        <input
          id="new-password"
          disabled={!open}
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          className="w-full rounded-2xl border border-border bg-card px-4 py-4 text-sm outline-none focus:border-terracotta disabled:opacity-60"
        />
        <Button
          variant="bare"
          size="bare"
          disabled={!open || busy}
          type="submit"
          className="btn btn--primary w-full"
        >
          {busy ? "Saving" : "Save password"}
        </Button>
      </form>
    </AppShell>
  );
}
