# FirmCV (`firmcv.com`) — Free ATS Resume Builder (Zero Subscription Traps)

Built with **React 19**, **TypeScript**, **React Router**, **Tailwind CSS v4**, **`pdf-lib`**, and **Cloudflare Workers + D1**.

## Features
- **Free Forever ATS Resume Builder (`/`)**: Zero signup, zero watermarks, 100% browser-local `localStorage` auto-save, JSON export/import, live split-screen preview, and real selectable-text vector PDF generation via `pdf-lib`.
- **Free ATS Keyword & Job Match Checker (`/checker`)**: Deterministic client-side keyword analyzer comparing your resume against any job posting (0 bytes uploaded, zero AI API burn).
- **One-Time Job Search Pass (`/pricing`, `/dashboard`)**: Flat **$12 30-Day Pass** or **$29 1-Year Pass** that **explicitly never auto-renews** — unlocks Executive/Compact templates, unlimited cloud resume versions in D1, shareable `/r/:slug` web-resume links, and matching Cover Letter PDF exports.
- **Hardened Magic-Link Auth & Stripe Webhooks**: SHA-256 hashed single-use login tokens, `HttpOnly`/`Secure` cookies, Web Crypto HMAC-SHA256 Stripe webhook verification, and idempotent `billing_events` tracking.
- **SEO & Honest Comparisons**: `/alternatives/zety`, `/alternatives/resume-io`, `/alternatives/myperfectresume`, dynamic `/sitemap.xml`, and `/robots.txt`.

## Local Development

```powershell
npm install
npm run db:migrate:local
npm run dev
```

## Verification Commands

```powershell
npm run typecheck
npm test
npm run build
```

## Production Launch Checklist (Cloudflare + Resend + Stripe Sub-Account)

1. **Provision Cloudflare D1**:
   ```powershell
   npx wrangler d1 create firmcv-db
   ```
   Paste the returned `database_id` into `wrangler.jsonc`, add your custom domain routes (`firmcv.com` + `www.firmcv.com`), and deploy:
   ```powershell
   npm run cf-typegen
   npm run db:migrate:remote
   npm run deploy
   ```
2. **Stripe Sub-Account (Under Your Same Stripe Login)**:
   - Create two **one-time** Payment Links: **30-Day Job Search Pass ($12)** and **1-Year Career Pass ($29)** (no recurring subscriptions!).
   - Paste their URLs into `wrangler.jsonc` (`STRIPE_PAYMENT_LINK_PASS_30_URL`, `STRIPE_PAYMENT_LINK_PASS_365_URL`).
   - Add webhook endpoint `https://firmcv.com/api/webhooks/billing` listening to `checkout.session.completed`, then run:
     ```powershell
     npx wrangler secret put STRIPE_WEBHOOK_SECRET
     npx wrangler secret put RESEND_API_KEY
     ```
