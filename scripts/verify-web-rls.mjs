import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const env = Object.fromEntries(
  readFileSync("apps/web/.env.local", "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i), line.slice(i + 1)];
    }),
);
const url = process.env.LOCAL_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
if (!url?.startsWith("http://127.0.0.1:"))
  throw new Error("RLS checks only run against local Supabase.");
const admin = createClient(url, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const users = [];
try {
  for (const role of ["owner", "other"]) {
    const email = `${role}-${randomUUID()}@rls.test`;
    const password = "StrongTest123!";
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: "RLS Student" },
    });
    if (error) throw error;
    users.push(data.user.id);
    const client = createClient(url, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false },
    });
    const login = await client.auth.signInWithPassword({ email, password });
    if (login.error) throw login.error;
    users[users.length - 1] = { id: data.user.id, client };
  }
  const [owner, other] = users;
  const mine = await owner.client.from("profiles").select("id");
  assert.deepEqual(
    mine.data.map((p) => p.id),
    [owner.id],
  );
  const denied = await owner.client
    .from("profiles")
    .update({ display_name: "Should not change" })
    .eq("id", other.id)
    .select();
  assert.deepEqual(denied.data, []);
  const actual = await admin.from("profiles").select("display_name").eq("id", other.id).single();
  assert.equal(actual.data.display_name, "RLS Student");
  const invalidSubject = await owner.client
    .from("user_subjects")
    .insert({ user_id: other.id, subject_id: "30000000-0000-4000-8000-000000000001" });
  assert.ok(invalidSubject.error);
  const anonymous = createClient(url, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false },
  });
  const hidden = await anonymous.from("profiles").select("id");
  assert.ok(hidden.error || hidden.data.length === 0);
  const directUpload = await owner.client.storage
    .from("avatars")
    .upload(`${owner.id}/bypass.png`, new Uint8Array([0x89, 0x50, 0x4e, 0x47]), {
      contentType: "image/png",
    });
  assert.ok(directUpload.error);
  const validProfile = {
    p_display_name: "Valid Student",
    p_faculty_id: "10000000-0000-4000-8000-000000000001",
    p_program_id: "20000000-0000-4000-8000-000000000001",
    p_study_year: 3,
    p_subject_ids: ["30000000-0000-4000-8000-000000000001"],
    p_meeting_mode: "remote",
    p_study_style: "quiet",
  };
  const saved = await owner.client.rpc("update_student_profile", validProfile);
  assert.ifError(saved.error);
  const invalidPreferences = await owner.client.rpc("update_student_profile", {
    ...validProfile,
    p_display_name: "Should Roll Back",
    p_subject_ids: ["30000000-0000-4000-8000-000000000002"],
    p_meeting_mode: "invalid-mode",
  });
  assert.ok(invalidPreferences.error);
  const preserved = await owner.client
    .from("profiles")
    .select("display_name")
    .eq("id", owner.id)
    .single();
  assert.equal(preserved.data.display_name, "Valid Student");
  const preservedSubjects = await owner.client.from("user_subjects").select("subject_id");
  assert.deepEqual(
    preservedSubjects.data.map((row) => row.subject_id),
    validProfile.p_subject_ids,
  );
  const anonymousRpc = await anonymous.rpc("update_student_profile", validProfile);
  assert.ok(anonymousRpc.error);
  console.log(
    "PASS: RLS isolation, anonymous access denied, direct upload denied, profile transaction and rollback verified.",
  );
} finally {
  for (const user of users)
    await admin.auth.admin.deleteUser(typeof user === "string" ? user : user.id);
}
