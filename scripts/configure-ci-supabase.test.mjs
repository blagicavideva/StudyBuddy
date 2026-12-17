import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./configure-ci-supabase.mjs", import.meta.url));
const config = readFileSync(new URL("../supabase/config.jsonc", import.meta.url), "utf8");

function fixture(run) {
  const cwd = mkdtempSync(path.join(tmpdir(), "studybuddy-ci-auth-"));
  assert.equal(path.dirname(path.resolve(cwd)), path.resolve(tmpdir()));
  assert.ok(path.basename(cwd).startsWith("studybuddy-ci-auth-"));
  mkdirSync(path.join(cwd, "supabase"));
  const file = path.join(cwd, "supabase/config.jsonc");
  writeFileSync(file, config);
  try { run(cwd, file); } finally { rmSync(cwd, { recursive: true, force: true }); }
}

test("CI confirmation and recovery links use loopback hosts, even with LAN config", () => fixture((cwd, file) => {
  execFileSync(process.execPath, [script], { cwd, env: { ...process.env, CI: "true" } });
  const result = readFileSync(file, "utf8");
  assert.match(result, /"site_url":\s*"http:\/\/localhost:3100"/);
  assert.match(result, /"external_url":\s*"http:\/\/127\.0\.0\.1:54321\/auth\/v1"/);
  const redirects = JSON.parse(result.match(/"additional_redirect_urls":\s*(\[[^\]]*\])/)[1]);
  assert.deepEqual(redirects.map(url => new URL(url).hostname), ["localhost", "127.0.0.1"]);
  assert.ok(redirects.every(url => url.endsWith("/auth/callback**")));
  assert.ok(result.includes('// The public URL that Auth serves on.'));
}));

test("ordinary local runs cannot overwrite Wi-Fi settings", () => fixture((cwd, file) => {
  const result = spawnSync(process.execPath, [script], { cwd, env: { ...process.env, CI: "false" } });
  assert.notEqual(result.status, 0);
  assert.equal(readFileSync(file, "utf8"), config);
}));

test("unexpected configuration is rejected without a partial write", () => fixture((cwd, file) => {
  const incomplete = config.replace(/"external_url":\s*"[^"]*",/, "");
  writeFileSync(file, incomplete);
  const result = spawnSync(process.execPath, [script], { cwd, env: { ...process.env, CI: "true" } });
  assert.notEqual(result.status, 0);
  assert.equal(readFileSync(file, "utf8"), incomplete);
}));
