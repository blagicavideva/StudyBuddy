import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const schema = z.object({ user: z.uuid(), group: z.uuid(), id: z.uuid(), expires: z.number().int() });
type Ticket = z.infer<typeof schema>;
function signature(payload: string) {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("Missing server configuration");
  return createHmac("sha256", secret).update("material-upload:" + payload).digest();
}
export function issueMaterialTicket(user: string, group: string) {
  const value: Ticket = { user, group, id: randomUUID(), expires: Date.now() + 15 * 60_000 };
  const payload = Buffer.from(JSON.stringify(value)).toString("base64url");
  return { ticket: payload + "." + signature(payload).toString("base64url"), path: stagingPath(value) };
}
export function stagingPath(value: Ticket) { return `staging/${value.user}/${value.id}`; }
export function readMaterialTicket(ticket: unknown): Ticket | null {
  if (typeof ticket !== "string" || ticket.length > 1000) return null;
  const parts = ticket.split(".");
  if (parts.length !== 2 || !/^[A-Za-z0-9_-]+$/.test(parts[0]) || !/^[A-Za-z0-9_-]+$/.test(parts[1])) return null;
  const actual = Buffer.from(parts[1], "base64url"), expected = signature(parts[0]);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")));
    return parsed.success && parsed.data.expires > Date.now() ? parsed.data : null;
  } catch { return null; }
}
