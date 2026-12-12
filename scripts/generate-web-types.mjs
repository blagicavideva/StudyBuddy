import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { format, resolveConfig } from "prettier";
const output = execFileSync(
  process.execPath,
  ["node_modules/supabase/dist/supabase.js", "gen", "types", "--schema", "public"],
  { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
);
if (!output.includes("export type Database"))
  throw new Error("Supabase did not return database types.");
const target = "apps/web/src/lib/supabase/database.types.ts";
writeFileSync(
  target,
  await format(output, { ...(await resolveConfig(target)), parser: "typescript" }),
);
console.log("Supabase database types generated.");
