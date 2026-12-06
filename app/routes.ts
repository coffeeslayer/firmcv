import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("checker", "routes/checker.tsx"),
  route("dashboard", "routes/dashboard._index.tsx"),
  route("r/:slug", "routes/r.$slug.tsx"),
  route("pricing", "routes/pricing.tsx"),
  route("alternatives/:slug", "routes/alternatives.$slug.tsx"),
  route("terms", "routes/terms.tsx"),
  route("privacy", "routes/privacy.tsx"),
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.tsx"),
  route("auth/verify", "routes/auth.verify.tsx"),
  route("api/webhooks/billing", "routes/api.webhooks.billing.ts"),
  route("sitemap.xml", "routes/sitemap[.]xml.ts"),
  route("robots.txt", "routes/robots[.]txt.ts"),
] satisfies RouteConfig;
