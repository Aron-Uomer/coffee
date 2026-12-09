import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { whenAuthReady } from "@/lib/shop/api/auth";

/*
 * The customer's private pages.
 *
 * `whenAuthReady` rather than a plain "is anyone signed in" check: on Neon
 * the session lives in an httpOnly cookie the browser cannot read, so asking
 * synchronously on a cold page load answers "nobody" and would bounce a
 * signed-in customer to the sign-in form every time they opened /account
 * directly. Waiting costs one tick on browser storage and one round trip on
 * Neon, and is correct on both.
 */

export const Route = createFileRoute("/_authenticated")({
  // Sessions live in the browser, so these pages are never server-rendered.
  ssr: false,
  beforeLoad: async ({ location }) => {
    const user = await whenAuthReady();
    if (!user) throw redirect({ to: "/auth", search: { redirect: location.pathname } });
    return { user };
  },
  component: () => <Outlet />,
});
