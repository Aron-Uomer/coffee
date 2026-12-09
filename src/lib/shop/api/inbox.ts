import * as local from "../inbox";
import * as nn from "../neonclient/inbox";
import { usingNeon } from "./backend";

/* The postbag, whichever backend is behind it. */

export type Message = local.Message;
export type Subscriber = local.Subscriber;

export function listMessages(): Promise<Message[]> {
  if (usingNeon) return nn.listMessages();
  return Promise.resolve(local.listMessages());
}

export function sendMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<Message> {
  if (usingNeon) return nn.sendMessage(input);
  return Promise.resolve(local.sendMessage(input));
}

export function listSubscribers(): Promise<Subscriber[]> {
  if (usingNeon) return nn.listSubscribers();
  return Promise.resolve(local.listSubscribers());
}

export function subscribeEmail(email: string): Promise<boolean> {
  if (usingNeon) return nn.subscribeEmail(email);
  return Promise.resolve(local.subscribeEmail(email));
}

export function watchInbox(listener: () => void): () => void {
  if (usingNeon) return nn.watchInbox();
  return local.watchInbox(listener);
}

export const messageRef = local.messageRef;
