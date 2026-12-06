import { createRequestHandler } from "react-router";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Canonicalize www.firmcv.com -> https://firmcv.com
    if (url.hostname === "www.firmcv.com") {
      url.hostname = "firmcv.com";
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    return requestHandler(request);
  },
} satisfies ExportedHandler<Env>;
