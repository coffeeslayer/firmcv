import { findOrCreateUser, type AppUser } from "./auth.server";

export const PASS_30_DAYS = 30;
export const PASS_365_DAYS = 365;

export interface StripeWebhookEvent {
  id: string;
  type: string;
  data?: {
    object?: {
      id?: string;
      mode?: "payment" | "subscription" | "setup";
      customer?: string | null;
      customer_email?: string | null;
      customer_details?: {
        email?: string | null;
      } | null;
      client_reference_id?: string | null;
      amount_total?: number | null;
      status?: string;
    };
  };
}

export interface BillingProcessResult {
  status: "processed" | "duplicate" | "ignored";
  eventType: string;
  action?: string;
  email?: string;
  passExpiresAt?: string;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (normA.length !== normB.length || normA.length === 0) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < normA.length; i++) {
    diff |= normA.charCodeAt(i) ^ normB.charCodeAt(i);
  }
  return diff === 0;
}

export async function computeHmacSha256Hex(
  payload: string,
  secret: string,
): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  toleranceSeconds = 300,
  nowEpochSeconds = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (!signatureHeader || !webhookSecret) return false;

  let timestamp: number | null = null;
  const v1Signatures: string[] = [];

  for (const part of signatureHeader.split(",")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key === "t") {
      const parsed = Number(val);
      if (Number.isFinite(parsed)) timestamp = parsed;
    } else if (key === "v1" && val) {
      v1Signatures.push(val);
    }
  }

  if (timestamp === null || v1Signatures.length === 0) return false;
  if (Math.abs(nowEpochSeconds - timestamp) > toleranceSeconds) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = await computeHmacSha256Hex(signedPayload, webhookSecret);
  return v1Signatures.some((sig) => timingSafeEqualHex(expected, sig));
}

export function buildStripeCheckoutUrl(
  basePaymentLinkUrl: string,
  user?: Pick<AppUser, "id" | "email"> | null,
): string {
  const trimmed = basePaymentLinkUrl.trim();
  if (!trimmed) return "/pricing";
  if (!user) return trimmed;
  try {
    const url = new URL(trimmed);
    url.searchParams.set("prefilled_email", user.email);
    url.searchParams.set("client_reference_id", user.id);
    return url.toString();
  } catch {
    return trimmed;
  }
}

export function computeExtendedPassExpiry(
  currentExpiresAt: string | null,
  addDays: number,
  nowMs = Date.now(),
): string {
  const currentMs = currentExpiresAt ? Date.parse(currentExpiresAt) : 0;
  const baseMs = Number.isFinite(currentMs) && currentMs > nowMs ? currentMs : nowMs;
  return new Date(baseMs + addDays * 86400 * 1000).toISOString();
}

async function resolveStripeUser(
  db: D1Database,
  obj: NonNullable<StripeWebhookEvent["data"]>["object"],
): Promise<AppUser | null> {
  if (!obj) return null;

  if (obj.client_reference_id) {
    const byId = await db
      .prepare("SELECT * FROM users WHERE id = ?")
      .bind(obj.client_reference_id)
      .first<AppUser>();
    if (byId) return byId;
  }

  if (obj.customer) {
    const byCustomer = await db
      .prepare("SELECT * FROM users WHERE billing_customer_id = ?")
      .bind(obj.customer)
      .first<AppUser>();
    if (byCustomer) return byCustomer;
  }

  const email = (obj.customer_details?.email ?? obj.customer_email ?? "")
    .trim()
    .toLowerCase();
  if (email) {
    return findOrCreateUser(db, email);
  }

  return null;
}

/**
 * Processes one-time Stripe Checkout Pass purchases idempotently.
 * FirmCV NEVER uses auto-renewing subscriptions:
 * - $12 (amount_total < 2000 cents) -> +30 days Job Search Pass
 * - $29 (amount_total >= 2000 cents) -> +365 days Career Pass
 */
export async function processStripeWebhook(
  db: D1Database,
  event: StripeWebhookEvent,
  nowMs = Date.now(),
): Promise<BillingProcessResult> {
  const eventType = event.type || "unknown";
  const eventId = event.id;
  const obj = event.data?.object;

  if (!eventId || !obj) {
    return { status: "ignored", eventType };
  }

  const existing = await db
    .prepare("SELECT event_id FROM billing_events WHERE event_id = ?")
    .bind(eventId)
    .first<{ event_id: string }>();

  if (existing) {
    return { status: "duplicate", eventType };
  }

  const user = await resolveStripeUser(db, obj);
  if (!user) {
    return { status: "ignored", eventType };
  }

  const customerId = obj.customer ?? null;
  let action = "none";
  let passExpiresAt: string | undefined;

  if (eventType === "checkout.session.completed" && obj.mode === "payment") {
    const daysToAdd =
      (obj.amount_total ?? 0) >= 2000 ? PASS_365_DAYS : PASS_30_DAYS;
    passExpiresAt = computeExtendedPassExpiry(
      user.pass_expires_at,
      daysToAdd,
      nowMs,
    );

    await db
      .prepare(
        `UPDATE users
         SET pass_expires_at = ?,
             billing_customer_id = COALESCE(?, billing_customer_id)
         WHERE id = ?`,
      )
      .bind(passExpiresAt, customerId, user.id)
      .run();

    action = `granted_${daysToAdd}_day_pass`;
  }

  await db
    .prepare(
      `INSERT INTO billing_events (event_id, event_name, user_email)
       VALUES (?, ?, ?)`,
    )
    .bind(eventId, eventType, user.email)
    .run();

  return {
    status: "processed",
    eventType,
    action,
    email: user.email,
    passExpiresAt,
  };
}
