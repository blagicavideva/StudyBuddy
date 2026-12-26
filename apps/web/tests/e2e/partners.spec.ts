import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { localInput } from "../../src/features/calendar/dates";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const password = `Testa1-${randomUUID()}`;
const people: { id: string; email: string }[] = [];
let groupId: string | undefined;
test.beforeAll(async () => {
  for (const name of ["Partner Ana", "Partner Bor", "Partner Cene"]) {
    const email = `partner-${randomUUID()}@e2e.studybuddy.test`;
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: name, locale: "sl" } });
    if (error || !data.user) throw error ?? new Error("No user");
    people.push({ id: data.user.id, email });
  }
});
test.afterAll(async () => {
  if (groupId) await admin.from("groups").delete().eq("id", groupId);
  for (const person of people) await admin.auth.admin.deleteUser(person.id);
});
test("study partners match overlapping requests and create one private group on acceptance", async ({ page }) => {
  test.setTimeout(120000);
  const { data: subject, error } = await admin.from("subjects").select("id").limit(1).single();
  if (error || !subject) throw error ?? new Error("No subject");
  const subjectId = subject.id;
  await admin.from("user_subjects").insert(people.map(p => ({ user_id: p.id, subject_id: subject.id }))).throwOnError();
  const clients = [];
  for (const person of people) {
    const client = createClient(url, key, { auth: { persistSession: false } });
    const result = await client.auth.signInWithPassword({ email: person.email, password });
    if (result.error) throw result.error;
    clients.push(client);
  }
  const [ana, bor, cene] = clients;
  const start = new Date(Math.ceil((Date.now() + 2 * 86400000) / 60000) * 60000);
  const end = new Date(start.getTime() + 3600000);
  async function save(client: typeof ana, topic: string, from: Date, to: Date) {
    const { data, error: failure } = await client.rpc("save_study_request", { p_id: null!, p_subject: subjectId,
      p_topic: topic, p_start: from.toISOString(), p_end: to.toISOString(), p_meeting: "remote", p_style: "quiet" });
    if (failure) throw failure;
    return data;
  }
  const borRequest = await save(bor, "Python vaje", start, end);
  const ceneRequest = await save(cene, "Drug termin", new Date(+start + 86400000), new Date(+end + 86400000));
  await page.goto("/sl/login");
  await page.getByLabel("E-pošta", { exact: true }).fill(people[0].email);
  await page.getByLabel("Geslo", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto("/sl/partners");
  await page.getByText("Objavi termin", { exact: true }).click();
  const form = page.locator("form").filter({ has: page.getByRole("button", { name: "Objavi zahtevo" }) });
  await form.getByLabel("Predmet", { exact: true }).selectOption(subject.id);
  await form.getByLabel("Tema učenja").fill("Python priprava");
  await form.getByLabel("Začetek").fill(localInput(start.toISOString(), "Europe/Ljubljana"));
  await form.getByLabel("Konec").fill(localInput(end.toISOString(), "Europe/Ljubljana"));
  await form.getByLabel("Način srečanja").selectOption("remote");
  await form.getByLabel("Način učenja").selectOption("quiet");
  await form.getByRole("button", { name: "Objavi zahtevo" }).click();
  await expect(page.getByRole("heading", { name: "Partner Bor" })).toBeVisible();
  await expect(page.getByText("Ujemanje 100/100")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Partner Cene" })).toHaveCount(0);
  const own = await ana.from("study_requests").select("id").eq("user_id", people[0].id).single();
  if (own.error) throw own.error;
  const source = own.data.id;
  expect((await bor.from("study_requests").select("id").eq("id", source)).data).toEqual([]);
  expect((await cene.rpc("discover_study_partners", { p_source: source })).data).toEqual([]);
  expect((await ana.rpc("send_study_invitation", { p_source: source, p_request: ceneRequest })).error).toBeTruthy();
  await page.getByRole("button", { name: "Pošlji povabilo" }).click();
  await expect(page.getByText("Stanje: Čaka")).toBeVisible();
  expect((await ana.rpc("send_study_invitation", { p_source: source, p_request: borRequest })).error).toBeTruthy();
  const inbox = await bor.rpc("my_study_invitations");
  if (inbox.error) throw inbox.error;
  const invitation = inbox.data.find((i: { direction: string; id: string }) => i.direction === "incoming")!;
  expect(invitation).toBeTruthy();
  expect((await cene.rpc("respond_study_invitation", { p_id: invitation.id, p_accept: true })).error).toBeTruthy();
  const accepted = await bor.rpc("respond_study_invitation", { p_id: invitation.id, p_accept: true });
  if (accepted.error) throw accepted.error;
  groupId = accepted.data;
  expect((await bor.rpc("respond_study_invitation", { p_id: invitation.id, p_accept: true })).data).toBe(groupId);
  const members = await admin.from("group_members").select("user_id").eq("group_id", groupId);
  expect(members.data?.map(m => m.user_id).sort()).toEqual([people[0].id, people[1].id].sort());
  expect((await admin.from("group_events").select("id").eq("group_id", groupId)).data).toHaveLength(1);
  await page.reload();
  await expect(page.getByRole("link", { name: "Odpri zasebno skupino" })).toBeVisible();
  expect((await bor.rpc("close_study_request", { p_id: source })).error).toBeTruthy();
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Zapri zahtevo" }).click();
  await expect(page.getByText("Zaprto", { exact: false })).toBeVisible();
});
