"use server";

import { sendReminderTest, sendReminderToUnbooked } from "@/lib/nye-reminder";

export type SendState = { ok?: boolean; message?: string };

export async function sendTest(_prev: SendState, form: FormData): Promise<SendState> {
  const to = String(form.get("to") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { ok: false, message: "Type the email to send the test to." };
  return sendReminderTest(to);
}

export async function sendAll(_prev: SendState, form: FormData): Promise<SendState> {
  if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "SEND")
    return { ok: false, message: "Type SEND in the box to confirm." };
  return sendReminderToUnbooked();
}
