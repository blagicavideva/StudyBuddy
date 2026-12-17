import { readFileSync, writeFileSync } from "node:fs";

if (process.env.CI !== "true") {
  throw new Error("This configuration step is only for CI; local Wi-Fi settings are left unchanged.");
}

const file = "supabase/config.jsonc";
let source = readFileSync(file, "utf8");
const settings = {
  site_url: "http://localhost:3100",
  external_url: "http://127.0.0.1:54321/auth/v1",
  additional_redirect_urls: [
    "http://localhost:3100/auth/callback**",
    "http://127.0.0.1:3100/auth/callback**",
  ],
};

// Keep JSONC comments intact. Fail if the expected fields change rather than
// silently starting Auth with a developer's LAN address.
for (const [key, value] of Object.entries(settings)) {
  const pattern = new RegExp(`("${key}"\\s*:\\s*)(?:"[^"\\r\\n]*"|\\[[^\\]]*\\])`, "g");
  const matches = [...source.matchAll(pattern)];
  if (matches.length !== 1) throw new Error(`Expected exactly one Supabase ${key} setting.`);
  source = source.replace(pattern, (_match, prefix) => prefix + JSON.stringify(value));
}

writeFileSync(file, source);
console.log("Supabase CI Auth URLs configured for localhost; no LAN addresses used.");
