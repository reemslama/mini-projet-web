import { serve } from "bun";
import index from "./index.html";

const isProduction = process.env.NODE_ENV === "production";
const distDir = `${import.meta.dir}/../dist`;

// Keycloak silent check-sso iframe endpoint (prevents full-page redirect on load).
const silentCheckSso = new Response(
  '<!doctype html><html><body><script>parent.postMessage(location.href, location.origin);</script></body></html>',
  { headers: { "content-type": "text/html; charset=utf-8" } },
);

const server = serve({
  port: Number(process.env.PORT ?? 3000),
  routes: {
    "/silent-check-sso.html": silentCheckSso,
    ...(isProduction
      ? {
          "/*": async (req: Request) => {
            const pathname = new URL(req.url).pathname;
            const candidate = pathname === "/" ? "/index.html" : pathname;
            const file = Bun.file(`${distDir}${candidate}`);
            if (await file.exists()) return new Response(file);
            return new Response(Bun.file(`${distDir}/index.html`));
          },
        }
      : {
          // Serve index.html for all unmatched routes.
          "/*": index,
        }),
  },

  development: !isProduction && {
    // Enable browser hot reloading in development
    hmr: true,

    // Echo console logs from the browser to the server
    console: true,
  },
});

console.log(`🚀 Server running at ${server.url}`);
