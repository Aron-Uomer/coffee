import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";

import { currentUser, onAuthChange, type ShopUser } from "@/lib/shop/api/auth";

type SessionState = { user: ShopUser | null; ready: boolean };

const SessionContext = createContext<SessionState>({ user: null, ready: false });

/**
 * The one place the signed-in account is read. Kept at the root so protected
 * routes and cached private queries always agree on who is signed in.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ user: null, ready: false });
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    let live = true;
    let lastId: string | null = null;

    /** Stores the account and reports whether it is a different one. */
    const apply = (user: ShopUser | null) => {
      if (!live) return false;
      const id = user?.id ?? null;
      const switched = lastId !== id;
      lastId = id;
      setState((prev) =>
        prev.ready && prev.user?.id === id && prev.user?.displayName === user?.displayName
          ? prev
          : { user, ready: true },
      );
      return switched;
    };

    // Storage is only readable in the browser, so the first read happens here.
    apply(currentUser());

    const stop = onAuthChange((user) => {
      if (!apply(user)) return;
      queueMicrotask(() => {
        if (!live) return;
        void router.invalidate();
        // Signing out clears the cache explicitly; don't refetch private data.
        if (user) void queryClient.invalidateQueries();
      });
    });

    return () => {
      live = false;
      stop();
    };
  }, [router, queryClient]);

  return createElement(SessionContext.Provider, { value: state }, children);
}

export function useSession() {
  return useContext(SessionContext);
}
