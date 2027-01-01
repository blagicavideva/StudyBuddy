import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { issueMaterialTicket } from "@/lib/material-upload-ticket";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "forbidden" }, { status: 401 });
  const input = z.object({ groupId: z.uuid() }).safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "invalidInput" }, { status: 400 });
  const { data: group } = await supabase.from("groups").select("id").eq("id", input.data.groupId).maybeSingle();
  if (!group) return Response.json({ error: "forbidden" }, { status: 403 });
  const { ticket, path } = issueMaterialTicket(user.id, group.id);
  const { data, error } = await createAdminClient().storage.from("materials").createSignedUploadUrl(path);
  if (error || !data) return Response.json({ error: "uploadFailed" }, { status: 500 });
  return Response.json({ ticket, path, token: data.token }, { headers: { "Cache-Control": "no-store" } });
}
