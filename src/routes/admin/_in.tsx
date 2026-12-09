import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { whenAdminReady } from "@/lib/shop/api/admin";

/*
 * Everything on the roastery desk except the way in.
 *
 * A pathless layout, so /admin/login is a sibling and stays reachable while
 * signed out.
 *
 * One question, asked of the backend: is an admin signed in? How that is
 * answered differs — a server call that reads `is_admin` on Neon, or a
 * separate local session that owes nothing to the customer one — and
 * `whenAdminReady` is where that difference belongs. Asking it here, in terms
 * of customer auth, is what made the desk bounce its own operator back to the
 * sign-in page.
 *
 * The guard is still client-side. That is a UI convenience, not the
 * protection — `requireAdmin()` in the server functions is what actually
 * refuses a non-admin, and it does so whether the request comes from this app
 * or from curl.
 */

export const Route = createFileRoute("/admin/_in")({
  ssr: false,
  beforeLoad: async () => {
    const admin = await whenAdminReady();
    if (!admin) throw redirect({ to: "/admin/login" });
    return { admin };
  },
  component: () => <Outlet />,
});
