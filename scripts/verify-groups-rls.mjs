import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const env = Object.fromEntries(
  readFileSync("apps/web/.env.local", "utf8")
    .split(/\r?\n/)
    .filter((x) => x && !x.startsWith("#"))
    .map((x) => {
      const i = x.indexOf("=");
      return [x.slice(0, i), x.slice(i + 1)];
    }),
);
const url = process.env.LOCAL_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
if (!url?.startsWith("http://127.0.0.1:")) throw new Error("Local Supabase only.");
const admin = createClient(url, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } }),
  people = [];
function ok(result) {
  if (result.error) throw result.error;
  return result.data;
}
const subject = "30000000-0000-4000-8000-000000000001",
  otherSubject = "30000000-0000-4000-8000-000000000002";
let attemptedPath;
try {
  for (const name of ["Owner", "Member", "Outsider"]) {
    const email = `group-${randomUUID()}@rls.test`,
      password = "StrongTest123!";
    const user = ok(
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { display_name: name },
      }),
    ).user;
    people.push({ id: user.id });
    const client = createClient(url, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false },
    });
    ok(await client.auth.signInWithPassword({ email, password }));
    people.at(-1).client = client;
  }
  const [owner, member, outsider] = people;
  const anonymous = createClient(url, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false },
  });
  const groupId = ok(
    await owner.client.rpc("create_study_group", {
      p_name: "Private RLS Group",
      p_subject_id: subject,
      p_visibility: "private",
    }),
  );
  const publicId = ok(
    await owner.client.rpc("create_study_group", {
      p_name: "Second Private RLS Group",
      p_subject_id: otherSubject,
    }),
  );
  assert.equal(
    ok(await owner.client.from("groups").select("visibility").eq("id", groupId).single())
      .visibility,
    "private",
  );
  assert.deepEqual(ok(await outsider.client.from("groups").select("id").eq("id", groupId)), []);
  assert.deepEqual(ok(await outsider.client.rpc("discover_groups", { p_group_id: groupId })), []);
  assert.deepEqual(ok(await outsider.client.rpc("discover_groups", { p_group_id: publicId })), []);
  assert.deepEqual(ok(await outsider.client.from("groups").select("id").eq("id", publicId)), []);
  const anonymousGroups = await anonymous.from("groups").select("id").eq("id", groupId);
  assert.ok(anonymousGroups.error || anonymousGroups.data.length === 0);
  assert.ok((await anonymous.rpc("discover_groups", { p_group_id: groupId })).error);
  assert.ok((await member.client.rpc("join_study_group", {})).error);
  assert.ok((await member.client.rpc("join_study_group", { p_group_id: groupId })).error);
  assert.ok(
    (await member.client.rpc("join_study_group", { p_code: "000000000000000000000000" })).error,
  );
  assert.ok((await owner.client.rpc("leave_study_group", { p_group_id: groupId })).error);
  const expired = ok(await owner.client.rpc("create_group_invite", { p_group_id: groupId }))[0];
  ok(
    await admin
      .from("group_invites")
      .update({ expires_at: new Date(Date.now() - 60000).toISOString() })
      .eq("group_id", groupId),
  );
  assert.ok((await member.client.rpc("join_study_group", { p_code: expired.code })).error);
  const invitation = ok(await owner.client.rpc("create_group_invite", { p_group_id: groupId }))[0];
  assert.ok(
    (await outsider.client.from("group_invites").select("id").eq("id", invitation.invite_id)).data
      .length === 0,
  );
  assert.ok(
    (await outsider.client.rpc("revoke_group_invite", { p_invite_id: invitation.invite_id })).error,
  );
  ok(await owner.client.rpc("revoke_group_invite", { p_invite_id: expired.invite_id }));
  assert.ok((await member.client.rpc("join_study_group", { p_code: expired.code })).error);
  ok(await owner.client.rpc("revoke_group_invite", { p_invite_id: invitation.invite_id }));
  assert.ok((await member.client.rpc("join_study_group", { p_code: invitation.code })).error);
  const validInvitation = ok(await owner.client.rpc("create_group_invite", { p_group_id: groupId }))[0];
  ok(await member.client.rpc("join_study_group", { p_code: validInvitation.code }));
  ok(await member.client.rpc("join_study_group", { p_code: validInvitation.code }));
  assert.equal(
    ok(await member.client.from("groups").select("id").eq("id", groupId).single()).id,
    groupId,
  );
  assert.equal(
    ok(await member.client.rpc("group_member_cards", { p_group_id: groupId })).length,
    2,
  );
  assert.deepEqual(
    ok(await outsider.client.rpc("group_member_cards", { p_group_id: groupId })),
    [],
  );
  const event = ok(
    await owner.client
      .from("group_events")
      .insert({
        group_id: groupId,
        creator_id: owner.id,
        title: "Shared study session",
        starts_at: new Date(Date.now() + 86400000).toISOString(),
      })
      .select()
      .single(),
  );
  const message = ok(
    await owner.client
      .from("group_messages")
      .insert({
        group_id: groupId,
        author_id: owner.id,
        content: "Let's prepare together.",
      })
      .select()
      .single(),
  );
  const task = ok(
    await owner.client
      .from("group_tasks")
      .insert({
        group_id: groupId,
        title: "Review the notes",
      })
      .select()
      .single(),
  );
  for (const [table, row] of [
    ["group_events", event],
    ["group_messages", message],
    ["group_tasks", task],
  ]) {
    assert.equal(ok(await member.client.from(table).select("id").eq("id", row.id)).length, 1);
    assert.deepEqual(ok(await outsider.client.from(table).select("id").eq("id", row.id)), []);
  }
  const uses = ok(
    await owner.client
      .from("group_invites")
      .select("uses")
      .eq("group_id", groupId)
      .eq("revoked", false)
      .order("created_at", { ascending: false }),
  );
  assert.equal(uses[0].uses, 1);
  const forgedRole = await member.client
    .from("group_members")
    .update({ role: "owner" })
    .eq("group_id", groupId)
    .eq("user_id", member.id)
    .select();
  assert.ok(forgedRole.error || forgedRole.data.length === 0);
  assert.ok(
    (
      await member.client.rpc("manage_group_member", {
        p_group_id: groupId,
        p_user_id: owner.id,
        p_action: "remove",
      })
    ).error,
  );
  const material = ok(
    await owner.client
      .from("materials")
      .insert({
        group_id: groupId,
        subject_id: subject,
        author_id: owner.id,
        title: "Private study notes",
        kind: "note",
        content: "Only members can read this.",
      })
      .select()
      .single(),
  );
  assert.equal(
    ok(await member.client.from("materials").select("id").eq("id", material.id)).length,
    1,
  );
  assert.deepEqual(
    ok(await outsider.client.from("materials").select("id").eq("id", material.id)),
    [],
  );
  assert.ok(
    (
      await member.client.from("materials").insert({
        group_id: groupId,
        subject_id: otherSubject,
        author_id: member.id,
        title: "Wrong subject",
        kind: "note",
        content: "Invalid",
      })
    ).error,
  );
  const fakeId = randomUUID();
  assert.ok(
    (
      await member.client.from("materials").insert({
        id: fakeId,
        group_id: groupId,
        subject_id: subject,
        author_id: member.id,
        title: "Forged path",
        kind: "pdf",
        mime_type: "application/pdf",
        size_bytes: 20,
        storage_path: `${publicId}/${fakeId}/file.pdf`,
      })
    ).error,
  );
  ok(
    await owner.client
      .from("saved_materials")
      .insert({ user_id: owner.id, material_id: material.id }),
  );
  assert.ok(
    (
      await outsider.client
        .from("saved_materials")
        .insert({ user_id: outsider.id, material_id: material.id })
    ).error,
  );
  const note = ok(
    await owner.client
      .from("personal_notes")
      .insert({ user_id: owner.id, title: "Private note", content: "Personal" })
      .select()
      .single(),
  );
  assert.deepEqual(
    ok(await member.client.from("personal_notes").select("id").eq("id", note.id)),
    [],
  );
  assert.ok(
    (
      await member.client
        .from("personal_notes")
        .insert({ user_id: owner.id, title: "Forbidden note", content: "No" })
    ).error,
  );
  attemptedPath = `${groupId}/${randomUUID()}/bypass.png`;
  assert.ok(
    (
      await member.client.storage
        .from("materials")
        .upload(attemptedPath, new Uint8Array([0x89, 0x50, 0x4e, 0x47]), {
          contentType: "image/png",
        })
    ).error,
  );
  ok(await owner.client.rpc("transfer_group", { p_group_id: groupId, p_user_id: member.id }));
  const nextOwner = ok(
    await member.client.from("groups").select("owner_id").eq("id", groupId).single(),
  );
  assert.equal(nextOwner.owner_id, member.id);
  ok(await owner.client.rpc("leave_study_group", { p_group_id: groupId }));
  assert.deepEqual(ok(await owner.client.from("materials").select("id").eq("id", material.id)), []);
  assert.deepEqual(ok(await owner.client.from("saved_materials").select("material_id")), []);
  console.log(
    "PASS: private group isolation, required/invalid/expired/revoked/valid invite codes, idempotent join, member access to materials/events/messages/tasks, role protection, transfer and leave.",
  );
} finally {
  if (attemptedPath) await admin.storage.from("materials").remove([attemptedPath]);
  for (const person of people) await admin.auth.admin.deleteUser(person.id);
}
