import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { readProfile, whenAuthReady } from "@/lib/shop/api/auth";
import { getOrder, listOrders, watchOrders } from "@/lib/shop/api/orders";
import { syncsAcrossDevices } from "@/lib/shop/api/backend";

/*
 * Private reads. Each one asks who is signed in first, so a cached page can
 * never show another account's details, and every order read is scoped to its
 * owner.
 *
 * `whenAuthReady` rather than a synchronous check, for the same reason the
 * route guard uses it: on Neon the session is fetched from the server, and a
 * query that fired before that answer arrived would throw "please sign in" at
 * a customer who is perfectly well signed in.
 */

const mustBeSignedIn = async () => {
  const user = await whenAuthReady();
  if (!user) throw new Error("Please sign in");
  return user;
};

export const profileOptions = queryOptions({
  queryKey: ["me"],
  queryFn: async () => {
    await mustBeSignedIn();
    const profile = await readProfile();
    if (!profile) throw new Error("Please sign in");
    return profile;
  },
});

export const historyOptions = queryOptions({
  queryKey: ["orders"],
  queryFn: async () => (await listOrders((await mustBeSignedIn()).id)).slice(0, 100),
});

export const orderOptions = (id: string) =>
  queryOptions({
    queryKey: ["order", id],
    queryFn: async () => getOrder((await mustBeSignedIn()).id, id),
    /*
     * The roastery changes status from the desk. On browser storage the desk
     * can only be another tab on this device, and that fires a storage event,
     * so there is nothing to poll for. Postgres over HTTP cannot push at all,
     * so a slow poll stands in for it. It runs
     * on Neon only, and stops once the order is finished with.
     */
    refetchInterval: (query) =>
      !syncsAcrossDevices || ["completed", "cancelled"].includes(query.state.data?.status ?? "")
        ? false
        : 30000,
  });

/**
 * Refreshes order views when the roastery changes a status.
 *
 * Only browser storage can tell us: it fires a storage event between tabs.
 * Neon has no push channel, which is why `orderOptions` keeps a slow poll
 * while an order is still open.
 */
export function useOrdersSync() {
  const queryClient = useQueryClient();
  useEffect(() => {
    let stop = () => {};
    let cancelled = false;

    void whenAuthReady().then((user) => {
      if (cancelled || !user) return;
      stop = watchOrders(() => {
        void queryClient.invalidateQueries({ queryKey: ["orders"] });
        void queryClient.invalidateQueries({ queryKey: ["order"] });
      });
    });

    return () => {
      cancelled = true;
      stop();
    };
  }, [queryClient]);
}
