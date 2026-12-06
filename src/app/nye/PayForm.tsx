"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { colours } from "@/lib/brand";
import s from "./nye.module.css";

// Stripe's embedded payment form (Checkout Session with ui_mode "form"). Stripe.js has to load
// from js.stripe.com, never bundled. Version matches the API version of our stripe SDK.
const STRIPE_JS = "https://js.stripe.com/endive/stripe.js";

type FormSdk = {
  createForm: (o: { layout: "expanded" }) => { mount: (el: HTMLElement) => void; on: (e: "confirm", cb: (ev: unknown) => void) => void; destroy?: () => void };
  loadActions: () => Promise<
    | { type: "success"; actions: { confirm: (o: { formConfirmEvent: unknown }) => Promise<unknown> } }
    | { type: "error"; error: { message: string } }
  >;
};
type StripeGlobal = (key: string) => { initCheckoutFormSdk: (o: object) => FormSdk };

export default function PayForm({
  publishableKey,
  clientSecret,
  ticketId,
}: {
  publishableKey: string;
  clientSecret: string;
  ticketId: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const Stripe = (window as unknown as { Stripe?: StripeGlobal }).Stripe;
    if (!loaded || !Stripe || !box.current) return;
    const el = box.current;
    let cancelled = false;
    let form: ReturnType<FormSdk["createForm"]> | null = null;

    (async () => {
      try {
        const checkout = Stripe(publishableKey).initCheckoutFormSdk({
          clientSecret,
          fonts: [{ family: "Archivo", src: `url(${window.location.origin}/fonts/archivo-variable-wdth-wght.woff2)`, weight: "400" }],
          appearance: {
            theme: "flat",
            labels: "auto",
            inputs: "spaced",
            variables: {
              borderRadius: "0px",
              colorBackground: colours.cream,
              colorPrimary: colours.red,
              colorDanger: colours.red,
              colorSuccess: colours.olive,
              colorText: colours.chocolate,
              fontFamily: "Archivo, sans-serif",
              fontSizeBase: "16px",
              spacingUnit: "4px",
            },
          },
        });
        if (cancelled) return;
        form = checkout.createForm({ layout: "expanded" });
        form.mount(el);
        const result = await checkout.loadActions();
        if (cancelled) return;
        if (result.type !== "success") {
          setError("Payments are having a moment. Try again in a minute.");
          return;
        }
        form.on("confirm", async (event) => {
          try {
            await result.actions.confirm({ formConfirmEvent: event });
          } catch (e) {
            console.error("payment confirm failed", e);
          }
        });
      } catch (e) {
        console.error("embedded form failed", e);
        setError("Payments are having a moment. Try again in a minute.");
      }
    })();

    return () => {
      cancelled = true;
      form?.destroy?.();
    };
  }, [loaded, publishableKey, clientSecret]);

  return (
    <div className={s.form}>
      <Script src={STRIPE_JS} strategy="afterInteractive" onReady={() => setLoaded(true)} />
      <p className="label">Pay</p>
      <div ref={box} />
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      <p className={s.small}>
        Your mats are held for 30 minutes. <Link href={`/nye/cancelled?t=${ticketId}`}>Change your details</Link>
      </p>
    </div>
  );
}
