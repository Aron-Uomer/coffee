import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/kit/app-shell";
import { cafe } from "@/lib/site";

const title = "Privacy: what Ambra Coffee keeps";
const description =
  "What Ambra Coffee stores when you order ahead, where it is kept, and how to remove it.";

export const Route = createFileRoute("/privacy")({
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
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <AppShell width="48rem">
      <h1>Privacy</h1>
      <div className="stack-4" style={{ marginTop: "32px", display: "grid", gap: "24px" }}>
        <p>
          Ordering ahead at {cafe.fullName} needs an account: an email address, a password and the
          name we call out at the counter. You can add a phone number and an address for delivery;
          neither is required.
        </p>
        <h2>Where it is kept</h2>
        <p>
          Your account, your details and your orders are stored in this browser, on this device.
          They are not sent to a server and we cannot read them. An account made in one browser is
          not visible in another.
        </p>
        <p>
          Your password is never stored. We keep a random salt and a PBKDF2-SHA256 digest of it, so
          the stored record cannot be read back as a password.
        </p>
        <h2>How to remove it</h2>
        <p>
          Clearing this site&apos;s data in your browser removes your account, your basket and your
          order history for good. There is nothing left on our side to delete.
        </p>
        <h2>Payment</h2>
        <p>
          No card details are asked for or stored anywhere on this site. You pay at the counter when
          you collect.
        </p>
      </div>
    </AppShell>
  );
}
