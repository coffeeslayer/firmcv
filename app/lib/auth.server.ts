import { redirect } from "react-router";

export interface AppUser {
  id: string;
  email: string;
  pass_expires_at: string | null;
  billing_customer_id: string | null;
  created_at: string;
}

const SESSION_COOKIE_NAME = "firmcv_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const MAGIC_LINK_TTL_MS = 1000 * 60 * 15; // 15 minutes

export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function randomTokenHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) result[key] = decodeURIComponent(val);
  }
  return result;
}

export function sanitizeNextPath(raw: string | null | undefined): string {
  const candidate = (raw ?? "/dashboard").trim();
  if (candidate.startsWith("/") && !candidate.startsWith("//")) {
    return candidate;
  }
  return "/dashboard";
}

export function buildSessionCookie(rawToken: string, isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (isSecure) parts.push("Secure");
  return parts.join("; ");
}

export function buildClearSessionCookie(isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (isSecure) parts.push("Secure");
  return parts.join("; ");
}

export function hasActivePass(
  user: Pick<AppUser, "pass_expires_at"> | null | undefined,
  nowIso = new Date().toISOString(),
): boolean {
  if (!user?.pass_expires_at) return false;
  return user.pass_expires_at > nowIso;
}

export async function findOrCreateUser(
  db: D1Database,
  rawEmail: string,
): Promise<AppUser> {
  const email = rawEmail.trim().toLowerCase();
  const existing = await db
    .prepare("SELECT * FROM users WHERE email = ?")
    .bind(email)
    .first<AppUser>();

  if (existing) {
    return existing;
  }

  const id = crypto.randomUUID();
  await db
    .prepare("INSERT INTO users (id, email) VALUES (?, ?)")
    .bind(id, email)
    .run();

  const created = await db
    .prepare("SELECT * FROM users WHERE id = ?")
    .bind(id)
    .first<AppUser>();

  if (!created) {
    throw new Error("Failed to create user record.");
  }
  return created;
}

export async function createMagicLink(
  db: D1Database,
  rawEmail: string,
  nextPath = "/dashboard",
): Promise<{ rawToken: string; expiresAt: string }> {
  const email = rawEmail.trim().toLowerCase();
  const safeNext = sanitizeNextPath(nextPath);
  const rawToken = randomTokenHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + MAGIC_LINK_TTL_MS).toISOString();

  await db
    .prepare(
      `INSERT INTO magic_links (token_hash, email, next_path, expires_at)
       VALUES (?, ?, ?, ?)`,
    )
    .bind(tokenHash, email, safeNext, expiresAt)
    .run();

  return { rawToken, expiresAt };
}

export async function consumeMagicLink(
  db: D1Database,
  rawToken: string,
): Promise<
  | { ok: true; user: AppUser; nextPath: string }
  | { ok: false; error: string }
> {
  const token = rawToken.trim();
  if (!token || token.length < 32) {
    return { ok: false, error: "Invalid sign-in link." };
  }

  const tokenHash = await sha256Hex(token);
  const record = await db
    .prepare(
      `SELECT token_hash, email, next_path, expires_at, used_at
       FROM magic_links
       WHERE token_hash = ?`,
    )
    .bind(tokenHash)
    .first<{
      token_hash: string;
      email: string;
      next_path: string;
      expires_at: string;
      used_at: string | null;
    }>();

  if (!record) {
    return { ok: false, error: "This sign-in link is invalid or has expired." };
  }
  if (record.used_at) {
    return {
      ok: false,
      error: "This sign-in link was already used. Request a fresh one below.",
    };
  }
  if (record.expires_at <= new Date().toISOString()) {
    return {
      ok: false,
      error: "This sign-in link expired after 15 minutes. Request a new one below.",
    };
  }

  const updateRes = await db
    .prepare(
      `UPDATE magic_links
       SET used_at = ?
       WHERE token_hash = ? AND used_at IS NULL`,
    )
    .bind(new Date().toISOString(), tokenHash)
    .run();

  if ((updateRes.meta?.changes ?? 1) === 0) {
    return {
      ok: false,
      error: "This sign-in link was already used. Request a fresh one below.",
    };
  }

  const user = await findOrCreateUser(db, record.email);
  return {
    ok: true,
    user,
    nextPath: sanitizeNextPath(record.next_path),
  };
}

export async function sendMagicLinkEmail(params: {
  apiKey: string;
  fromEmail: string;
  toEmail: string;
  magicUrl: string;
  appName?: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const appName = params.appName ?? "FirmCV";
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="margin:0 0 12px;font-size:20px;">Sign in to ${appName}</h2>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#475569;">
        Click below to open your saved resumes, cover letters, and shareable web-resume links. This single-use link expires in 15 minutes.
      </p>
      <a href="${params.magicUrl}" style="display:inline-block;background:#4338ca;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:10px;font-size:15px;">
        Sign in to ${appName}
      </a>
      <p style="margin:24px 0 0;font-size:12px;color:#64748b;line-height:1.5;">
        Zero subscriptions. Zero auto-renewals.<br/>
        Direct link: ${params.magicUrl}
      </p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: params.fromEmail,
        to: [params.toEmail],
        subject: `Your ${appName} sign-in link`,
        html,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      return {
        ok: false,
        error: `Email delivery failed (${res.status}): ${body.slice(0, 160)}`,
      };
    }

    const data = (await res.json()) as { id?: string };
    return { ok: true, id: data.id ?? "sent" };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to reach Resend API.",
    };
  }
}

export async function createSessionCookieHeader(
  db: D1Database,
  userId: string,
  requestUrl: string,
): Promise<string> {
  const rawToken = randomTokenHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(
    Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  ).toISOString();

  await db
    .prepare(
      "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
    )
    .bind(tokenHash, userId, expiresAt)
    .run();

  const isSecure = requestUrl.startsWith("https://");
  return buildSessionCookie(rawToken, isSecure);
}

export async function getSessionUser(
  request: Request,
  db: D1Database,
): Promise<AppUser | null> {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const tokenHash = await sha256Hex(rawToken);
  const row = await db
    .prepare(
      `SELECT u.*
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .bind(tokenHash, new Date().toISOString())
    .first<AppUser>();

  return row ?? null;
}

export async function requireUser(
  request: Request,
  db: D1Database,
): Promise<AppUser> {
  const user = await getSessionUser(request, db);
  if (!user) {
    const url = new URL(request.url);
    const next = encodeURIComponent(url.pathname + url.search);
    throw redirect(`/login?next=${next}`);
  }
  return user;
}

export async function destroySession(
  request: Request,
  db: D1Database,
): Promise<string> {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (rawToken) {
    const tokenHash = await sha256Hex(rawToken);
    await db
      .prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(tokenHash)
      .run();
  }
  const isSecure = request.url.startsWith("https://");
  return buildClearSessionCookie(isSecure);
}
