import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { analyzeAtsMatch } from "../app/lib/ats-analyzer";
import {
  generateCoverLetterPdfBytes,
  generateResumePdfBytes,
} from "../app/lib/resume-pdf";
import {
  SAMPLE_RESUME,
  sanitizeResumeSlug,
  resumeToPlainText,
} from "../app/lib/resume-schema";
import {
  buildSessionCookie,
  hasActivePass,
  sanitizeNextPath,
  sha256Hex,
} from "../app/lib/auth.server";
import {
  buildStripeCheckoutUrl,
  computeExtendedPassExpiry,
  computeHmacSha256Hex,
  processStripeWebhook,
  verifyStripeSignature,
} from "../app/lib/billing.server";

function createMockD1() {
  const users = new Map<
    string,
    {
      id: string;
      email: string;
      pass_expires_at: string | null;
      billing_customer_id: string | null;
      created_at: string;
    }
  >();
  const billingEvents = new Set<string>();

  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      return {
        bind(...vals: unknown[]) {
          args = vals;
          return this;
        },
        async first<T>() {
          if (sql.includes("FROM billing_events")) {
            const id = String(args[0]);
            return (billingEvents.has(id) ? { event_id: id } : null) as T | null;
          }
          if (sql.includes("FROM users WHERE id = ?")) {
            return (users.get(String(args[0])) ?? null) as T | null;
          }
          if (sql.includes("FROM users WHERE email = ?")) {
            const email = String(args[0]);
            const found = Array.from(users.values()).find((u) => u.email === email);
            return (found ?? null) as T | null;
          }
          if (sql.includes("FROM users WHERE billing_customer_id = ?")) {
            const cid = String(args[0]);
            const found = Array.from(users.values()).find(
              (u) => u.billing_customer_id === cid,
            );
            return (found ?? null) as T | null;
          }
          return null;
        },
        async run() {
          if (sql.includes("INSERT INTO users")) {
            const [id, email] = args as [string, string];
            users.set(id, {
              id,
              email,
              pass_expires_at: null,
              billing_customer_id: null,
              created_at: new Date().toISOString(),
            });
          } else if (sql.includes("UPDATE users")) {
            const [passExpiresAt, customerId, userId] = args as [
              string,
              string | null,
              string,
            ];
            const existing = users.get(userId);
            if (existing) {
              existing.pass_expires_at = passExpiresAt;
              if (customerId) existing.billing_customer_id = customerId;
            }
          } else if (sql.includes("INSERT INTO billing_events")) {
            billingEvents.add(String(args[0]));
          }
          return { meta: { changes: 1 } };
        },
      };
    },
  } as unknown as D1Database;

  return { db, users, billingEvents };
}

describe("FirmCV ATS PDF & Cover Letter Generator", () => {
  it("generates valid selectable vector PDFs across all 4 templates", async () => {
    for (const tpl of ["classic", "modern", "executive", "compact"] as const) {
      const bytes = await generateResumePdfBytes(SAMPLE_RESUME, tpl);
      const header = new TextDecoder().decode(bytes.slice(0, 5));
      expect(header).toBe("%PDF-");

      const parsed = await PDFDocument.load(bytes);
      expect(parsed.getPageCount()).toBeGreaterThanOrEqual(1);
    }
  });

  it("generates a valid matching Cover Letter PDF", async () => {
    const bytes = await generateCoverLetterPdfBytes(SAMPLE_RESUME, {
      recipientName: "Jordan Lee",
      companyName: "Acme Corp",
      roleTitle: "Senior Product Manager",
      openingHook: "Excited to bring 7 years of B2B SaaS growth to Acme Corp.",
      bodyParagraph: "Increased activation by 23% and cut tooling costs by $84k.",
      closingNote: "Looking forward to speaking next week.",
    });
    const parsed = await PDFDocument.load(bytes);
    expect(parsed.getPageCount()).toBe(1);
  });
});

describe("FirmCV ATS Keyword Analyzer", () => {
  it("scores strong resume-to-JD matches accurately and extracts missing terms", () => {
    const resumeText = resumeToPlainText(SAMPLE_RESUME);
    const jd =
      "Looking for a Product Manager skilled in SQL, Stripe billing, Kubernetes, Terraform, onboarding activation, and A/B testing.";
    const result = analyzeAtsMatch(resumeText, jd);

    expect(result.score).toBeGreaterThan(50);
    expect(result.matchedKeywords).toContain("sql");
    expect(result.matchedKeywords).toContain("stripe");
    expect(result.missingKeywords).toContain("kubernetes");
    expect(result.missingKeywords).toContain("terraform");
    expect(result.metricsCount).toBeGreaterThanOrEqual(4);
    expect(result.actionVerbsCount).toBeGreaterThanOrEqual(4);
  });
});

describe("FirmCV Auth & Slug Helpers", () => {
  it("sanitizes next paths and prevents open redirects", () => {
    expect(sanitizeNextPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeNextPath("//evil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("https://evil.com")).toBe("/dashboard");
  });

  it("produces secure session cookies and clean resume slugs", async () => {
    const cookie = buildSessionCookie("abc123", true);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Secure");

    const hash = await sha256Hex("hello");
    expect(hash).toHaveLength(64);
    expect(sanitizeResumeSlug("  Alex Rivera — Senior PM! ")).toBe(
      "alex-rivera-senior-pm",
    );
  });

  it("evaluates active one-time pass expiration accurately", () => {
    const now = "2026-12-06T12:00:00.000Z";
    expect(hasActivePass({ pass_expires_at: null }, now)).toBe(false);
    expect(
      hasActivePass({ pass_expires_at: "2026-12-05T12:00:00.000Z" }, now),
    ).toBe(false);
    expect(
      hasActivePass({ pass_expires_at: "2027-01-05T12:00:00.000Z" }, now),
    ).toBe(true);
  });
});

describe("FirmCV Stripe One-Time Pass Webhooks", () => {
  it("verifies valid Stripe HMAC signatures and rejects stale timestamps", async () => {
    const secret = "whsec_test_secret_123";
    const body = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
    const nowSec = 1700000000;
    const sig = await computeHmacSha256Hex(`${nowSec}.${body}`, secret);

    expect(
      await verifyStripeSignature(body, `t=${nowSec},v1=${sig}`, secret, 300, nowSec + 20),
    ).toBe(true);
    expect(
      await verifyStripeSignature(body, `t=${nowSec},v1=${sig}`, secret, 300, nowSec + 999),
    ).toBe(false);
    expect(
      await verifyStripeSignature(body, `t=${nowSec},v1=deadbeef`, secret, 300, nowSec),
    ).toBe(false);
  });

  it("grants +30 days for $12 pass, stacks extensions, and enforces idempotency", async () => {
    const { db, users } = createMockD1();
    const baseNow = Date.parse("2026-12-06T00:00:00.000Z");

    const event1 = {
      id: "evt_pass_30",
      type: "checkout.session.completed",
      data: {
        object: {
          mode: "payment" as const,
          customer: "cus_123",
          customer_email: "jobseeker@example.com",
          amount_total: 1200,
        },
      },
    };

    const res1 = await processStripeWebhook(db, event1, baseNow);
    expect(res1.status).toBe("processed");
    expect(res1.action).toBe("granted_30_day_pass");

    // Duplicate delivery is ignored
    const dup = await processStripeWebhook(db, event1, baseNow);
    expect(dup.status).toBe("duplicate");

    // Buying a 1-year pass ($29) stacks +365 days onto existing pass expiry
    const event2 = {
      id: "evt_pass_365",
      type: "checkout.session.completed",
      data: {
        object: {
          mode: "payment" as const,
          customer: "cus_123",
          customer_email: "jobseeker@example.com",
          amount_total: 2900,
        },
      },
    };
    const res2 = await processStripeWebhook(db, event2, baseNow);
    expect(res2.action).toBe("granted_365_day_pass");

    const user = Array.from(users.values())[0];
    const expectedStacked = computeExtendedPassExpiry(
      computeExtendedPassExpiry(null, 30, baseNow),
      365,
      baseNow,
    );
    expect(user.pass_expires_at).toBe(expectedStacked);
  });

  it("prefills email and client_reference_id on Stripe checkout URLs", () => {
    const url = buildStripeCheckoutUrl("https://buy.stripe.com/test123", {
      id: "usr_42",
      email: "alex@example.com",
    });
    expect(url).toContain("prefilled_email=alex%40example.com");
    expect(url).toContain("client_reference_id=usr_42");
  });
});
