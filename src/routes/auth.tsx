import { AppShell } from "@/components/kit/app-shell";
import { useSession } from "@/hooks/use-session";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { requestPasswordReset, signIn, signUp } from "@/lib/shop/api/auth";

type Search = { redirect?: string; mode?: "signin" | "signup" };

const safeRedirect = (value: unknown): string | undefined =>
  typeof value === "string" &&
  value.startsWith("/") &&
  !value.startsWith("//") &&
  !value.includes("\\")
    ? value
    : undefined;

const title = "Sign in: order ahead at Ambra Coffee";
const description =
  "Sign in or make an account to order coffee ahead at Ambra and follow it until it is handed over.";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const redirect = safeRedirect(s["redirect"]);
    const mode = s["mode"] === "signup" ? ("signup" as const) : undefined;
    return { ...(redirect ? { redirect } : {}), ...(mode ? { mode } : {}) };
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function Field({
  id,
  label,
  type = "text",
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        minLength={type === "password" ? 6 : undefined}
        required
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function AuthPage() {
  const { redirect, mode: wanted } = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(wanted ?? "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const { user, ready } = useSession();
  const dest = redirect ?? "/account";

  useEffect(() => {
    if (ready && user) void navigate({ to: dest, replace: true });
  }, [dest, navigate, user, ready]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      if (mode === "signin") {
        await signIn({ email, password });
        toast.success("Welcome back");
      } else if (mode === "signup") {
        await signUp({ name, email, password });
        toast.success("Your account is ready");
      } else {
        // No mail server on either backend, so the token comes back to the
        // page. Null means we have no account with that address.
        const grant = await requestPasswordReset(email);
        setResetToken(grant?.token ?? null);
        if (!grant) toast.success("If that email has an account, a reset link is on its way.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const titles = {
    signin: ["Welcome back", "Sign in to order ahead and follow your coffee."],
    signup: ["Make yourself at home", "Keep your details and past orders in one place."],
    forgot: ["Reset your password", "Enter the email on your account to get a reset link."],
  } as const;

  return (
    <AppShell width="34rem">
      {mode !== "forgot" && (
        <div className="btn-row" style={{ marginBottom: "32px" }}>
          {(["signin", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`btn ${mode === m ? "btn--primary" : "btn--secondary"}`}
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m);
                setResetToken(null);
              }}
            >
              {m === "signin" ? "Sign in" : "Sign up"}
            </button>
          ))}
        </div>
      )}

      <h1>{titles[mode][0]}</h1>
      <p style={{ marginTop: "16px", maxWidth: "46ch" }}>{titles[mode][1]}</p>

      {resetToken ? (
        <div style={{ marginTop: "32px", display: "grid", gap: "16px", justifyItems: "start" }}>
          <p>
            A roastery with a mail server would email this link. Ambra runs without one, so open it
            here instead. It works once and expires in 30 minutes.
          </p>
          <Link className="btn btn--primary" to="/reset-password" search={{ token: resetToken }}>
            Choose a new password
          </Link>
          <button
            type="button"
            className="link"
            onClick={() => {
              setResetToken(null);
              setMode("signin");
            }}
          >
            Back to sign in
          </button>
        </div>
      ) : (
        <form className="form" onSubmit={submit} style={{ marginTop: "32px" }}>
          {mode === "signup" && (
            <div className="field--full">
              <Field
                id="name"
                label="Your name"
                value={name}
                onChange={setName}
                autoComplete="name"
              />
            </div>
          )}
          <div className="field--full">
            <Field
              id="email"
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              autoComplete="email"
            />
          </div>
          {mode !== "forgot" && (
            <div className="field--full">
              <Field
                id="password"
                label="Password"
                type="password"
                value={password}
                onChange={setPassword}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
              />
            </div>
          )}

          <div className="btn-row">
            <button className="btn btn--primary" type="submit" disabled={busy}>
              {busy
                ? "One moment"
                : mode === "signin"
                  ? "Sign in"
                  : mode === "signup"
                    ? "Create account"
                    : "Get a reset link"}
            </button>
          </div>

          <p>
            {mode === "signin" && (
              <button type="button" className="link" onClick={() => setMode("forgot")}>
                Forgot your password?
              </button>
            )}
            {mode === "forgot" && (
              <button type="button" className="link" onClick={() => setMode("signin")}>
                Back to sign in
              </button>
            )}
            {mode === "signup" && (
              <span className="t-small muted">
                Your account stays in this browser. We never ask for card details — you pay at the
                counter.
              </span>
            )}
          </p>
        </form>
      )}
    </AppShell>
  );
}
