import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
// Invoke the installed CLI directly, without a shell or logging secret keys.
const output = execFileSync(
  process.execPath,
  ["node_modules/supabase/dist/supabase.js", "status", "-o", "json"],
  { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
);
const status = JSON.parse(output);
const value = (keys) => keys.map((key) => status[key]).find(Boolean);
const url = value(["API_URL", "api_url"]);
const publishable = value(["PUBLISHABLE_KEY", "publishable_key", "ANON_KEY", "anon_key"]);
const secret = value(["SECRET_KEY", "secret_key", "SERVICE_ROLE_KEY", "service_role_key"]);
if (!url || !publishable || !secret)
  throw new Error("Supabase status did not include required local credentials.");
writeFileSync(
  "apps/web/.env.local",
  `NEXT_PUBLIC_SUPABASE_URL=${url}\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${publishable}\nNEXT_PUBLIC_SITE_URL=http://localhost:3100\nSUPABASE_SECRET_KEY=${secret}\n`,
  { mode: 0o600 },
);
console.log("Local web environment saved to ignored apps/web/.env.local. No keys printed.");
