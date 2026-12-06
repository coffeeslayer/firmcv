export function loader() {
  const body = `User-agent: *
Allow: /
Disallow: /dashboard
Disallow: /login
Disallow: /auth/
Disallow: /r/

Sitemap: https://firmcv.com/sitemap.xml
`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
