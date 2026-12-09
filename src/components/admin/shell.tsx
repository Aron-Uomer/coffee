import { Link, useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Coffee, Inbox, LayoutDashboard, LogOut, Package, Users } from "lucide-react";

import { Toaster } from "@/components/ui/sonner";
import appCss from "@/styles.css?url";
import { adminCss } from "@/lib/asset-version";
import { adminSignOut, type Admin } from "@/lib/shop/api/admin";

/*
 * The roastery's own chrome.
 *
 * Not the shop's: no storefront nav, no closing footer, no screen rules. This
 * is a back office and should look like one — a fixed rail of sections, a
 * content column that is as tall as its content, and the shop's palette so it
 * still reads as Ambra.
 */

const sections = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/orders", label: "Orders", icon: Package, exact: false },
  { to: "/admin/coffee", label: "Coffee", icon: Coffee, exact: false },
  { to: "/admin/customers", label: "Customers", icon: Users, exact: false },
  { to: "/admin/inbox", label: "Inbox", icon: Inbox, exact: false },
] as const;

export function AdminShell({
  admin,
  title,
  lead,
  actions,
  children,
}: {
  admin: Admin;
  title: string;
  lead?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();

  function signOut() {
    adminSignOut();
    router.navigate({ to: "/admin/login" });
  }

  return (
    <>
      <link rel="stylesheet" href={appCss} precedence="default" />
      <link rel="stylesheet" href={adminCss} precedence="default" />

      <div className="admin">
        <aside className="admin__rail">
          <div className="admin__brand">
            <span className="admin__mark" aria-hidden="true" />
            <span>
              Ambra
              <span className="admin__brandsub">Roastery desk</span>
            </span>
          </div>

          <nav aria-label="Roastery sections">
            <ul className="admin__nav">
              {sections.map((section) => (
                <li key={section.to}>
                  <Link
                    to={section.to}
                    activeOptions={{ exact: section.exact }}
                    activeProps={{ "aria-current": "page" }}
                    className="admin__link"
                  >
                    <section.icon className="size-4 shrink-0" aria-hidden="true" />
                    {section.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="admin__who">
            <p className="admin__whoname">{admin.displayName}</p>
            <p className="admin__whomail">{admin.email}</p>
            <button type="button" onClick={signOut} className="admin__signout">
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </button>
            <Link to="/" className="admin__back">
              View the shop
            </Link>
          </div>
        </aside>

        <main className="admin__main" id="top">
          <header className="admin__head">
            <div>
              <h1 className="admin__title">{title}</h1>
              {lead && <p className="admin__lead">{lead}</p>}
            </div>
            {actions && <div className="admin__actions">{actions}</div>}
          </header>

          {children}
        </main>
      </div>

      <Toaster />
    </>
  );
}

/* ------------------------------------------------------------- furniture */

/** A figure with its label. The overview is built from these. */
export function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="admin-stat">
      <p className="admin-stat__label">{label}</p>
      <p className="admin-stat__value">{value}</p>
      {note && <p className="admin-stat__note">{note}</p>}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="admin-panel">
      <div className="admin-panel__head">
        <h2 className="admin-panel__title">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** What a list says when it has nothing in it yet. */
export function Empty({ children }: { children: ReactNode }) {
  return <p className="admin-empty">{children}</p>;
}
