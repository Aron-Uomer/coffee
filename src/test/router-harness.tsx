import type { ReactNode } from "react";
import { render } from "@testing-library/react";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";

/*
 * Renders a component that contains <Link>s.
 *
 * TanStack's Link reads the router, so a bare render throws. This builds the
 * smallest tree that resolves the links the shop uses, and renders the
 * component on its index route.
 */
export async function renderWithRouter(ui: ReactNode) {
  const rootRoute = createRootRoute();
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => <>{ui}</>,
  });
  const shopRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/coffee",
    component: () => null,
  });
  const productRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/coffee/$id",
    component: () => null,
  });

  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute, shopRoute, productRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });

  // RouterProvider resolves its first match asynchronously; without this the
  // tree is still empty when the first query runs.
  await router.load();
  return render(<RouterProvider router={router as never} />);
}
