import { createFileRoute } from "@tanstack/react-router";

import { when } from "@/components/admin/format";
import { useDesk } from "@/components/admin/desk";
import { AdminShell, Empty, Panel, Stat } from "@/components/admin/shell";
import { messageRef } from "@/lib/shop/api/inbox";

/*
 * What came in through the site.
 *
 * There is no mail server, so a contact form submission is kept here with the
 * shop's other records and the sender got a reference they can quote. Replies
 * happen by email, out of band — nothing here pretends to send one.
 */

export const Route = createFileRoute("/admin/_in/inbox")({
  head: () => ({
    meta: [{ title: "Inbox — Ambra desk" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: InboxPage,
});

function InboxPage() {
  const { admin } = Route.useRouteContext();
  const { messages, subscribers } = useDesk();
  if (!admin) return null;

  const mailto = (email: string, subject: string) =>
    `mailto:${email}?subject=${encodeURIComponent(subject ? `Re: ${subject}` : "Your message to Ambra")}`;

  return (
    <AdminShell
      admin={admin}
      title="Inbox"
      lead="Messages from the contact form and everyone who joined the email list. Replying opens your own mail client — the site does not send."
    >
      <div className="admin-stats">
        <Stat label="Messages" value={messages.length} />
        <Stat label="Email list" value={subscribers.length} />
      </div>

      <Panel title="Messages">
        {messages.length === 0 ? (
          <Empty>No messages yet.</Empty>
        ) : (
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>From</th>
                  <th>Subject</th>
                  <th>Message</th>
                  <th>When</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {messages.map((message) => (
                  <tr key={message.id}>
                    <td>
                      <span className="admin-strong">{message.name}</span>
                      <span className="admin-sub">{message.email}</span>
                    </td>
                    <td>
                      {message.subject || <span className="admin-sub">No subject</span>}
                      <span className="admin-sub">{messageRef(message.id)}</span>
                    </td>
                    <td style={{ whiteSpace: "pre-wrap", maxWidth: "46ch" }}>{message.message}</td>
                    <td>{when(message.sentAt)}</td>
                    <td>
                      <a
                        className="admin-btn"
                        href={mailto(message.email, message.subject)}
                        rel="noreferrer"
                      >
                        Reply
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel
        title="Email list"
        action={
          subscribers.length > 0 && (
            <a
              className="admin-btn"
              data-kind="quiet"
              href={`data:text/plain;charset=utf-8,${encodeURIComponent(
                subscribers.map((s) => s.email).join("\n"),
              )}`}
              download="ambra-email-list.txt"
            >
              Download the addresses
            </a>
          )
        }
      >
        {subscribers.length === 0 ? (
          <Empty>Nobody has signed up yet.</Empty>
        ) : (
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((subscriber) => (
                  <tr key={subscriber.email}>
                    <td className="admin-strong">{subscriber.email}</td>
                    <td>{when(subscriber.joinedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </AdminShell>
  );
}
