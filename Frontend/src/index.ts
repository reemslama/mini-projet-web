import { serve } from "bun";
import index from "./index.html";

const isProduction = process.env.NODE_ENV === "production";
const distDir = `${import.meta.dir}/../dist`;

// Proxy API calls through the frontend origin so the browser never hits a
// hardcoded gateway port (or CORS). In Docker the gateway is `api-gateway:8080`;
// in local dev it is `http://localhost:18080`.
const API_PROXY_TARGET = (
  process.env.API_PROXY_TARGET ??
  (isProduction ? "http://api-gateway:8080" : "http://localhost:18080")
).replace(/\/+$/, "");

const API_PREFIXES = ["/ms1", "/ms2", "/ms3", "/ms4", "/ms5", "/ms6", "/ms8", "/api"];

function isApiRequest(req: Request): boolean {
  const pathname = new URL(req.url).pathname;
  return API_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

async function proxyApi(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const headers = new Headers(req.headers);
  headers.delete("host");
  try {
    return await fetch(`${API_PROXY_TARGET}${url.pathname}${url.search}`, {
      method: req.method,
      headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer(),
      redirect: "manual",
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "API Gateway indisponible", detail: String(err) }),
      { status: 502, headers: { "content-type": "application/json" } },
    );
  }
}

// Keycloak silent check-sso iframe endpoint (prevents full-page redirect on load).
const silentCheckSso = new Response(
  '<!doctype html><html><body><script>parent.postMessage(location.href, location.origin);</script></body></html>',
  { headers: { "content-type": "text/html; charset=utf-8" } },
);

const apiRoutes = Object.fromEntries(
  API_PREFIXES.map((prefix) => [`${prefix}/*`, proxyApi]),
);

const server = serve({
  port: Number(process.env.PORT ?? 3000),
  routes: {
    "/silent-check-sso.html": silentCheckSso,
    ...apiRoutes,
    ...(isProduction
      ? {
          "/*": async (req: Request) => {
            if (isApiRequest(req)) return proxyApi(req);
            const pathname = new URL(req.url).pathname;
            const candidate = pathname === "/" ? "/index.html" : pathname;
            const file = Bun.file(`${distDir}${candidate}`);
            if (await file.exists()) return new Response(file);
            // Missing static asset (has an extension): do not return HTML for it.
            if (/\.[a-z0-9]+$/i.test(candidate)) {
              return new Response("Not found", { status: 404 });
            }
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

console.log(`🚀 Server running at ${server.url} (API proxy → ${API_PROXY_TARGET})`);
