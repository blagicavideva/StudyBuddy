import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvFile } from "node:process";
import { createClient } from "@supabase/supabase-js";

loadEnvFile("apps/web/.env.local");
const url = process.env.POMODORO_TEST_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname))
  throw new Error("Pomodoro checks only run on local Supabase.");
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});
const people = [];
function ok(result) {
  if (result.error) throw result.error;
  return result.data;
}
try {
  for (const name of ["Owner", "Other"]) {
    const email = `pomodoro-${randomUUID()}@rls.test`,
      password = `Testa1-${randomUUID()}`;
    const { user } = ok(
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { display_name: `Pomodoro ${name}` },
      }),
    );
    people.push({ id: user.id });
    const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false },
    });
    ok(await client.auth.signInWithPassword({ email, password }));
    people.at(-1).client = client;
  }
  const [owner, other] = people;
  const subject = ok(await admin.from("subjects").select("id").limit(1).single());
  const now = Date.now(),
    id = randomUUID();
  const session = {
    p_id: id,
    p_subject_id: subject.id,
    p_kind: "focus",
    p_started_at: new Date(now - 120000).toISOString(),
    p_finished_at: new Date(now - 60000).toISOString(),
    p_target_seconds: 60,
    p_completed: true,
    p_intervals: [{ start: now - 120000, end: now - 60000 }],
  };
  ok(await owner.client.rpc("save_pomodoro_session", session));
  ok(await owner.client.rpc("save_pomodoro_session", session));
  assert.equal(
    ok(await owner.client.from("pomodoro_sessions").select("id").eq("id", id)).length,
    1,
  );
  assert.deepEqual(ok(await other.client.from("pomodoro_sessions").select("id").eq("id", id)), []);
  // Knowing a session ID cannot transfer ownership or change its data.
  ok(await other.client.rpc("save_pomodoro_session", session));
  assert.deepEqual(ok(await other.client.from("pomodoro_sessions").select("id").eq("id", id)), []);
  assert.equal(
    ok(await admin.from("pomodoro_sessions").select("user_id").eq("id", id).single()).user_id,
    owner.id,
  );
  const direct = await owner.client
    .from("pomodoro_sessions")
    .insert({ id: randomUUID(), user_id: other.id });
  assert.ok(direct.error, "Unvalidated direct writes must be denied");
  const invalid = await owner.client.rpc("save_pomodoro_session", {
    ...session,
    p_id: randomUUID(),
    p_intervals: [{ start: now - 120000, end: now - 110000 }],
  });
  assert.ok(invalid.error, "A completed cycle cannot claim an incomplete duration");
  const overlap = await owner.client.rpc("save_pomodoro_session", {
    ...session,
    p_id: randomUUID(),
    p_completed: false,
    p_intervals: [
      { start: now - 120000, end: now - 80000 },
      { start: now - 90000, end: now - 70000 },
    ],
  });
  assert.ok(overlap.error);
  ok(
    await owner.client.rpc("save_pomodoro_session", {
      ...session,
      p_id: randomUUID(),
      p_completed: false,
      p_intervals: [{ start: now - 120000, end: now - 110000 }],
    }),
  );
  ok(
    await owner.client.rpc("save_pomodoro_session", {
      ...session,
      p_id: randomUUID(),
      p_kind: "short_break",
      p_subject_id: null,
    }),
  );
  const totals = ok(await owner.client.rpc("pomodoro_totals"))[0];
  assert.equal(Number(totals.seconds), 70);
  assert.equal(Number(totals.cycles), 1);
  assert.equal(Number(ok(await other.client.rpc("pomodoro_totals"))[0].seconds), 0);
  ok(await owner.client.from("pomodoro_settings").insert({ user_id: owner.id, focus_minutes: 30 }));
  assert.deepEqual(
    ok(await other.client.from("pomodoro_settings").select("user_id").eq("user_id", owner.id)),
    [],
  );
  assert.ok(
    (await other.client.from("pomodoro_settings").upsert({ user_id: owner.id, focus_minutes: 1 }))
      .error,
  );
  const anonymous = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false },
  });
  assert.ok(
    (await anonymous.rpc("save_pomodoro_session", { ...session, p_id: randomUUID() })).error,
  );
  console.log(
    "Pomodoro RLS passed: private sessions/settings, idempotent saves, validated intervals and focus-only totals.",
  );
} finally {
  for (const person of people) ok(await admin.auth.admin.deleteUser(person.id));
}
