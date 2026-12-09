import { fnMessages, fnSendMessage, fnSubscribe, fnSubscribers } from "../neon/server";

/* The postbag, over server functions. Writes are open; reads need an admin. */

export type Message = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  sentAt: string;
};
export type Subscriber = { email: string; joinedAt: string };

export async function listMessages(): Promise<Message[]> {
  return fnMessages();
}

export async function sendMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<Message> {
  return fnSendMessage({ data: input });
}

export async function listSubscribers(): Promise<Subscriber[]> {
  return fnSubscribers();
}

/** False when that address had already joined. */
export async function subscribeEmail(email: string): Promise<boolean> {
  const { joined } = await fnSubscribe({ data: { email } });
  return joined;
}

export const messageRef = (id: string) => id.replace(/-/g, "").slice(0, 6).toUpperCase();

export function watchInbox(): () => void {
  return () => {};
}
