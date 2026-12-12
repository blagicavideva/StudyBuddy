const http = require("node:http");
const { timingSafeEqual } = require("node:crypto");

const API_PREFIX = "/_studybuddy/api";
const TOKEN_HEADER = "x-studybuddy-dev-token";

function sendError(res, status, message) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify({ error: message }));
}

function createDevApiProxy({ token, port = 3000 }) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    throw new Error("API tunnel requires a fresh 32-byte token. Use npm run dev:tunnel.");
  }
  const expectedToken = Buffer.from(token);

  return (req, res, next) => {
    const path = (req.url ?? "").split("?")[0];
    if (path !== API_PREFIX && !path.startsWith(`${API_PREFIX}/`)) {
      return next();
    }

    const supplied = Buffer.from(String(req.headers[TOKEN_HEADER] ?? ""));
    if (supplied.length !== expectedToken.length || !timingSafeEqual(supplied, expectedToken)) {
      return sendError(res, 401, "Ponovno odpri aplikacijo z veljavno Expo povezavo.");
    }
    if (!["GET", "POST", "PATCH"].includes(req.method)) {
      return sendError(res, 405, "Metoda ni podprta.");
    }

    const headers = { ...req.headers };
    delete headers[TOKEN_HEADER];
    delete headers.host;
    delete headers.connection;

    // The upstream is fixed to this computer. Request URLs cannot select
    // another host or reach endpoints outside the API prefix.
    const upstream = http.request({
      hostname: "127.0.0.1",
      port,
      path: `/api${req.url.slice(API_PREFIX.length)}`,
      method: req.method,
      headers,
    }, (reply) => {
      res.writeHead(reply.statusCode ?? 502, {
        ...reply.headers,
        "cache-control": "no-store",
      });
      reply.pipe(res);
      reply.on("error", () => res.destroy());
    });

    upstream.setTimeout(30_000, () => upstream.destroy(new Error("API timeout")));
    upstream.on("error", () => {
      if (!res.headersSent) sendError(res, 502, "API ni dosegljiv. Na računalniku zaženi npm run dev:api.");
      else res.destroy();
    });
    req.on("aborted", () => upstream.destroy());
    res.on("close", () => {
      if (!res.writableEnded) upstream.destroy();
    });
    req.pipe(upstream);
  };
}

module.exports = { createDevApiProxy };
