import { z } from "zod";

import { KEY, randomId, read, subscribe, write } from "./db";

/*
 * Contact messages and email sign-ups.
 *
 * There is no mail server behind the site, so a submission is kept with the
 * shop's other records and the sender gets a real confirmation with a
 * reference they can quote. The counter view lists what came in.
 */

const messageSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.string().min(3),
  subject: z.string(),
  message: z.string().min(1),
  sentAt: z.string(),
});
const messagesSchema = z.array(messageSchema);

const subscriberSchema = z.object({ email: z.string().min(3), joinedAt: z.string() });
const subscribersSchema = z.array(subscriberSchema);

export type Message = z.infer<typeof messageSchema>;
export type Subscriber = z.infer<typeof subscriberSchema>;

const MAX_MESSAGE = 4000;
const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

export function listMessages(): Message[] {
  return read(KEY.messages, messagesSchema, [] as Message[]).sort((a, b) =>
    b.sentAt.localeCompare(a.sentAt),
  );
}

export function sendMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Message {
  const email = input.email.trim().toLowerCase();
  if (!looksLikeEmail(email)) throw new Error("Please check your email address.");
  const name = input.name.trim();
  const message = input.message.trim();
  if (!name || !message) throw new Error("Please add your name and a message.");
  const record: Message = {
    id: randomId(),
    name: name.slice(0, 120),
    email,
    subject: input.subject.trim().slice(0, 200),
    message: message.slice(0, MAX_MESSAGE),
    sentAt: new Date().toISOString(),
  };
  write(KEY.messages, [...read(KEY.messages, messagesSchema, [] as Message[]), record]);
  return record;
}

export function listSubscribers(): Subscriber[] {
  return read(KEY.subscribers, subscribersSchema, [] as Subscriber[]);
}

/** Returns false when that address had already signed up. */
export function subscribeEmail(rawEmail: string): boolean {
  const email = rawEmail.trim().toLowerCase();
  if (!looksLikeEmail(email)) throw new Error("Please check your email address.");
  const existing = listSubscribers();
  if (existing.some((s) => s.email === email)) return false;
  write(KEY.subscribers, [...existing, { email, joinedAt: new Date().toISOString() }]);
  return true;
}

export const messageRef = (id: string) => id.replace(/-/g, "").slice(0, 6).toUpperCase();

/** Fires when a message arrives or somebody joins the email list. */
export function watchInbox(listener: () => void): () => void {
  const stopMessages = subscribe(KEY.messages, listener);
  const stopSubscribers = subscribe(KEY.subscribers, listener);
  return () => {
    stopMessages();
    stopSubscribers();
  };
}
