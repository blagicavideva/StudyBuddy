export type ActionResult<T = undefined> = { error?: string; data?: T; success?: boolean };
export function databaseError(error: { message?: string } | null): { error: string } {
  const message = error?.message ?? "";
  if (message.includes("not_allowed")) return { error: "forbidden" };
  if (message.includes("invalid_invite")) return { error: "invalidInvite" };
  if (message.includes("owner_transfer_required")) return { error: "transferFirst" };
  return { error: "failed" };
}
