import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const password = `Testa1-${randomUUID()}`;
const people: { id: string; email: string }[] = [];
let groupId: string | undefined;

test.beforeAll(async () => {
  for (const name of ["Owner", "Member", "Outsider"]) {
    const email = `security-${randomUUID()}@e2e.studybuddy.test`;
    const { data, error } = await admin.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { display_name: name, locale: "sl" },
    });
    if (error || !data.user) throw error ?? new Error("No test user");
    people.push({ id: data.user.id, email });
  }
});

test.afterAll(async () => {
  if (groupId) await admin.from("groups").delete().eq("id", groupId);
  for (const person of people) await admin.auth.admin.deleteUser(person.id);
});

test("task and notification permissions prevent impersonation and unauthorized changes", async () => {
  const clients = [];
  for (const person of people) {
    const client = createClient(url, key, { auth: { persistSession: false } });
    const { error } = await client.auth.signInWithPassword({ email: person.email, password });
    if (error) throw error;
    clients.push(client);
  }
  const [owner, member, outsider] = clients;
  const { data: subject } = await admin.from("subjects").select("id").limit(1).single().throwOnError();
  const created = await owner.rpc("create_study_group", { p_name: "Security test", p_subject_id: subject!.id }).throwOnError();
  groupId = created.data;
  await admin.from("group_members").insert({ group_id: groupId, user_id: people[1].id, role: "member" }).throwOnError();
  const task = await owner.from("group_tasks").insert({ group_id: groupId, title: "Task", description: "Study" })
    .select("id").single().throwOnError();
  const taskId = task.data!.id;
  expect((await member.from("group_tasks").update({ creator_id: people[1].id }).eq("id", taskId)).error).toBeTruthy();
  expect((await member.from("group_tasks").update({ title: "Changed" }).eq("id", taskId)).error).toBeTruthy();
  expect((await outsider.rpc("set_group_task_completion", { p_task_id: taskId, p_completed: true })).error).toBeTruthy();
  await member.rpc("set_group_task_completion", { p_task_id: taskId, p_completed: true }).throwOnError();
  const completed = await owner.from("group_tasks").select("creator_id,completed_by").eq("id", taskId).single().throwOnError();
  expect(completed.data).toEqual({ creator_id: people[0].id, completed_by: people[1].id });
  const notifications = await member.from("user_notifications").select("id,title").eq("group_id", groupId!).eq("kind", "task").single().throwOnError();
  expect(notifications.data!.title).toBe("Task");
  expect((await member.from("user_notifications").update({ title: "Forged" }).eq("id", notifications.data!.id)).error).toBeTruthy();
  await member.from("user_notifications").update({ read_at: new Date().toISOString() }).eq("id", notifications.data!.id).throwOnError();
  expect((await member.rpc("notify_group", { p_group_id: groupId })).error).toBeTruthy();
  expect((await member.from("tutoring_requests").insert({
    student_id: people[1].id, tutor_id: people[0].id, status: "accepted",
  })).error).toBeTruthy();
});
