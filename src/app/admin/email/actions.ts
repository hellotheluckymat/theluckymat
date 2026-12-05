"use server";

import { sendCodeTest, sendCodeToWaitlist } from "@/lib/waitlist-email";

export type SendState = { ok?: boolean; message?: string };

export async function sendTest(_prev: SendState, form: FormData): Promise<SendState> {
  const to = String(form.get("to") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { ok: false, message: "Type the email to send the test to." };
  return sendCodeTest(to);
}

export async function sendAll(_prev: SendState, form: FormData): Promise<SendState> {
  if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "SEND")
    return { ok: false, message: "Type SEND in the box to confirm." };
  return sendCodeToWaitlist();
}
