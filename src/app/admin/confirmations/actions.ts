"use server";

import { sendConfirmTest, sendMissingConfirmations } from "@/lib/nye-confirm";
import { catchMissedPayments } from "@/lib/nye-settle";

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

export async function checkStripe(): Promise<SendState> {
  try {
    const r = await catchMissedPayments();
    if (r.checked === 0) return { ok: true, message: "Nothing waiting. Every order matches Stripe." };
    const bits = [`Checked ${r.checked} unfinished ${r.checked === 1 ? "order" : "orders"} with Stripe.`];
    bits.push(r.recovered ? `${r.recovered} had paid and are now booked and emailed.` : "None of them had paid.");
    if (r.freed) bits.push(`${r.freed} expired unpaid and their mats are free again.`);
    if (r.errors) bits.push(`${r.errors} couldn't be checked, try again in a minute.`);
    return { ok: r.errors === 0, message: bits.join(" ") };
  } catch (e) {
    return { ok: false, message: `Couldn't reach Stripe: ${e instanceof Error ? e.message : String(e)}`.slice(0, 300) };
  }
}
