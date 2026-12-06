import { env } from "cloudflare:workers";
import { redirect } from "react-router";
import type { Route } from "./+types/logout";
import { destroySession } from "../lib/auth.server";

export async function action({ request }: Route.ActionArgs) {
  const clearCookie = await destroySession(request, env.DB);
  return redirect("/", {
    headers: { "Set-Cookie": clearCookie },
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const clearCookie = await destroySession(request, env.DB);
  return redirect("/", {
    headers: { "Set-Cookie": clearCookie },
  });
}
