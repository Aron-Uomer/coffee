import { createFileRoute, redirect } from "@tanstack/react-router";

/*
 * The counter has moved to the roastery desk.
 *
 * It was the staff view back when being signed in as any customer was enough
 * to move an order along. /admin replaces it with its own account and its own
 * sign-in. The redirect is kept so an old bookmark still lands somewhere
 * useful, and it sits here rather than under `_authenticated` so it does not
 * ask for a customer sign-in on the way to a staff page.
 */

export const Route = createFileRoute("/counter")({
  beforeLoad: () => {
    throw redirect({ to: "/admin", replace: true });
  },
});
