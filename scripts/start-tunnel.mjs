import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const mobile = path.join(root, "apps", "mobile");
const stateFile = path.join(mobile, ".expo", "studybuddy-tunnel.json");

try {
  const response = await fetch("http://127.0.0.1:3000/api/health", { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error("API health check failed");
} catch {
  console.error("Najprej zaženi bazo in API: npm run db:up, nato npm run dev:api.");
  process.exit(1);
}

const token = randomBytes(32).toString("hex");
await mkdir(path.dirname(stateFile), { recursive: true });
// Local diagnostic state; .expo/ is ignored by Git. Never print the token.
await writeFile(stateFile, JSON.stringify({ token }), { mode: 0o600 });

console.log("Zaganjam Expo in začasen API tunel. Za ustavitev pritisni Ctrl+C.");
const child = spawn(process.execPath, [
  path.join(root, "node_modules", "expo", "bin", "cli"),
  "start", "--tunnel", "--port", "8082",
], {
  cwd: mobile,
  stdio: "inherit",
  env: {
    ...process.env,
    STUDYBUDDY_DEV_API_PROXY: "1",
    EXPO_PUBLIC_API_MODE: "expo-tunnel",
    EXPO_PUBLIC_DEV_API_TOKEN: token,
  },
});

process.on("SIGINT", () => child.kill("SIGINT"));
process.on("SIGTERM", () => child.kill("SIGTERM"));
child.on("error", async (error) => {
  console.error(error.message);
  await rm(stateFile, { force: true });
  process.exitCode = 1;
});
child.on("exit", async (code) => {
  await rm(stateFile, { force: true });
  process.exitCode = code ?? 0;
});
