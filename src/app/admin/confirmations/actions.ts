"use server";

import { sendConfirmTest, sendMissingConfirmations } from "@/lib/nye-confirm";

export type SendState = { ok?: boolean; message?: string };

export async function sendTest(_prev: SendState, form: FormData): Promise<SendState> {
  const to = String(form.get("to") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { ok: false, message: "Type the email to send the test to." };
  return sendConfirmTest(to);
}

export async function sendMissing(_prev: SendState, form: FormData): Promise<SendState> {
  if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "SEND")
    return { ok: false, message: "Type SEND in the box to confirm." };
  return sendMissingConfirmations();
}
