const { test } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { randomBytes } = require("node:crypto");
const { once } = require("node:events");
const { createDevApiProxy } = require("./dev-api-proxy.cjs");

test("development proxy protects the API and forwards JSON, queries and errors", async (t) => {
  const token = randomBytes(32).toString("hex");
  let upstreamCalls = 0;
  const upstream = http.createServer(async (req, res) => {
    upstreamCalls++;
    const body = [];
    for await (const chunk of req) body.push(chunk);
    res.writeHead(201, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      path: req.url,
      method: req.method,
      body: JSON.parse(Buffer.concat(body).toString()),
      leakedToken: req.headers["x-studybuddy-dev-token"] ?? null,
    }));
  });
  upstream.listen(0, "127.0.0.1");
  await once(upstream, "listening");

  const proxy = createDevApiProxy({ token, port: upstream.address().port });
  const server = http.createServer((req, res) => proxy(req, res, () => {
    res.writeHead(404);
    res.end("Not a proxy route");
  }));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  t.after(() => { server.closeAllConnections(); server.close(); upstream.closeAllConnections(); upstream.close(); });

  for (const supplied of [undefined, "wrong-token"]) {
    const response = await fetch(`${origin}/_studybuddy/api/groups`, {
      headers: supplied ? { "x-studybuddy-dev-token": supplied } : {},
    });
    assert.equal(response.status, 401);
  }
  assert.equal(upstreamCalls, 0);

  const response = await fetch(`${origin}/_studybuddy/api/groups?q=Programiranje%201`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-studybuddy-dev-token": token },
    body: JSON.stringify({ name: "Študijska skupina" }),
  });
  assert.equal(response.status, 201);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), {
    path: "/api/groups?q=Programiranje%201",
    method: "POST",
    body: { name: "Študijska skupina" },
    leakedToken: null,
  });

  assert.equal((await fetch(`${origin}/status`)).status, 404);
  assert.equal((await fetch(`${origin}/_studybuddy/apix/groups`)).status, 404);
  assert.equal((await fetch(`${origin}/_studybuddy/api/groups`, {
    method: "DELETE", headers: { "x-studybuddy-dev-token": token },
  })).status, 405);
  assert.equal(upstreamCalls, 1);

  upstream.closeAllConnections();
  await new Promise((resolve) => upstream.close(resolve));
  const unavailable = await fetch(`${origin}/_studybuddy/api/health`, {
    headers: { "x-studybuddy-dev-token": token },
  });
  assert.equal(unavailable.status, 502);
  assert.match((await unavailable.json()).error, /API/);
});
