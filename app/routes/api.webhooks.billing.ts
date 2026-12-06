import { env } from "cloudflare:workers";
import type { Route } from "./+types/api.webhooks.billing";
import {
  processStripeWebhook,
  verifyStripeSignature,
  type StripeWebhookEvent,
} from "../lib/billing.server";

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const rawBody = await request.text();
  const sigHeader = request.headers.get("Stripe-Signature");
  const webhookSecret =
    (env as unknown as Record<string, string | undefined>)
      .STRIPE_WEBHOOK_SECRET ?? "";

  const valid = await verifyStripeSignature(rawBody, sigHeader, webhookSecret);
  if (!valid) {
    return Response.json(
      { ok: false, error: "Invalid Stripe signature" },
      { status: 401 },
    );
  }

  let event: StripeWebhookEvent;
  try {
    event = JSON.parse(rawBody) as StripeWebhookEvent;
  } catch {
    return Response.json(
      { ok: false, error: "Malformed JSON payload" },
      { status: 400 },
    );
  }

  const result = await processStripeWebhook(env.DB, event);
  return Response.json({ ok: true, ...result });
}
