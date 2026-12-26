import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import type { Json } from "../../src/lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const password = `Testa1-${randomUUID()}`;
const people: { id: string; email: string }[] = [];
let groupId: string;
test.beforeAll(async () => {
  for (const name of ["Discussion Owner", "Discussion Member", "Discussion Outsider"]) {
    const email = `discussion-${randomUUID()}@e2e.studybuddy.test`;
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: name, locale: "sl" } });
    if (error || !data.user) throw error ?? new Error("No test user");
    people.push({ id: data.user.id, email });
  }
});
test.afterAll(async () => {
  if (groupId) await admin.from("groups").delete().eq("id", groupId);
  for (const person of people) await admin.auth.admin.deleteUser(person.id);
});
test("polls and answers enforce membership, deadlines, votes and accepted-answer ownership", async ({ page }) => {
  test.setTimeout(120000);
  const clients = [];
  for (const person of people) {
    const client = createClient(url, key, { auth: { persistSession: false } });
    const { data: session, error } = await client.auth.signInWithPassword({ email: person.email, password });
    if (error) throw error;
    if (!session.session) throw new Error("No test session");
    await client.realtime.setAuth(session.session.access_token);
    clients.push(client);
  }
  const [owner, member, outsider] = clients;
  const { data: subject, error: subjectError } = await admin.from("subjects").select("id").limit(1).single();
  if (subjectError) throw subjectError;
  const created = await owner.rpc("create_study_group", { p_name: "Razprava test", p_subject_id: subject.id });
  if (created.error) throw created.error;
  groupId = created.data;
  const membership = await admin.from("group_members").insert({ group_id: groupId, user_id: people[1].id, role: "member" });
  if (membership.error) throw membership.error;
  async function act(client: typeof owner, action: string, data: Json, fails = false) {
    const result = await client.rpc("group_discussion_action", { p_group_id: groupId, p_action: action, p_data: data });
    if (fails) { expect(result.error).toBeTruthy(); return ""; }
    if (result.error) throw new Error(`${action}: ${result.error.message}`);
    return result.data;
  }
  const closes = new Date(Date.now() + 3600000).toISOString();
  const poll = await act(owner, "poll_create", { question: "Kdaj se učimo?", kind: "schedule", multiple: false, closes_at: closes,
    options: [
      { label: "Prvi termin", start: "2027-12-26T09:00:00.000Z", end: "2027-12-26T10:00:00.000Z", location: "FERI" },
      { label: "Drugi termin", start: "2027-12-27T09:00:00.000Z", end: "2027-12-27T10:00:00.000Z" },
    ] });
  const { data: options } = await owner.from("poll_options").select("id").eq("poll_id", poll).order("label");
  expect(options).toHaveLength(2);
  let receive: () => void = () => {};
  const received = new Promise<void>(resolve => { receive = resolve; });
  const channel = member.channel(`test-poll-${poll}`, {
    config: { postgres_changes_options: { wait: true, timeout: 20000 } },
  }).on("postgres_changes",
    { event: "UPDATE", schema: "public", table: "polls", filter: `group_id=eq.${groupId}` },
    payload => { if (payload.new.id === poll && Number(payload.new.revision) > 0) receive(); });
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Realtime subscription timed out")), 30000);
      channel.subscribe((status, error) => {
        if (status === "SUBSCRIBED") { clearTimeout(timeout); resolve(); }
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") { clearTimeout(timeout); reject(error ?? new Error(status)); }
      });
    });
    await act(member, "poll_vote", { id: poll, options: [options![0].id] });
    await Promise.race([received, new Promise<never>((_, reject) => {
      const timer = setTimeout(() => reject(new Error("No realtime poll update")), 10000);
      void received.then(() => clearTimeout(timer));
    })]);
  } finally { await member.removeChannel(channel); }
  await act(member, "poll_vote", { id: poll, options: options!.map(o => o.id) }, true);
  await act(outsider, "poll_vote", { id: poll, options: [options![0].id] }, true);
  expect((await outsider.from("polls").select("id").eq("id", poll)).data).toEqual([]);
  await admin.from("polls").update({ closes_at: "2020-01-01T00:00:00Z" }).eq("id", poll).throwOnError();
  await act(member, "poll_vote", { id: poll, options: [] }, true);
  const event = await act(owner, "poll_event", { id: poll, option: options![0].id });
  expect(await act(owner, "poll_event", { id: poll, option: options![0].id })).toBe(event);
  await act(member, "poll_event", { id: poll, option: options![0].id }, true);
  await admin.from("group_events").delete().eq("id", event).throwOnError();
  const converted = await owner.from("polls").select("event_id,converted_at").eq("id", poll).single();
  expect(converted.data?.event_id).toBeNull();
  expect(converted.data?.converted_at).toBeTruthy();
  await act(owner, "poll_event", { id: poll, option: options![0].id }, true);
  const multi = await act(owner, "poll_create", { question: "Katera gradiva?", kind: "text", multiple: true,
    closes_at: closes, options: [{ label: "Zapiski" }, { label: "Vaje" }] });
  const multiOptions = await owner.from("poll_options").select("id").eq("poll_id", multi);
  await act(member, "poll_vote", { id: multi, options: multiOptions.data!.map(o => o.id) });
  await act(member, "poll_vote", { id: multi, options: [] });
  const direct = await member.from("poll_votes").insert({ poll_id: multi, option_id: multiOptions.data![0].id, user_id: people[1].id });
  expect(direct.error).toBeTruthy();
  const q = await act(owner, "question_create", { title: "Kako deluje zanka?", body: "Primer vprašanja", tags: ["Python"] });
  const q2 = await act(member, "question_create", { title: "Drugo vprašanje", body: "Druga vsebina", tags: [] });
  const a = await act(member, "answer_create", { question: q, body: "Tako deluje zanka." });
  const otherAnswer = await act(member, "answer_create", { question: q2, body: "Drug odgovor." });
  await act(owner, "accept", { question: q, answer: otherAnswer }, true);
  await act(member, "accept", { question: q, answer: a }, true);
  await act(owner, "accept", { question: q, answer: a });
  await act(owner, "answer_vote", { question: q, answer: a, value: "1" });
  await act(owner, "answer_vote", { question: q, answer: a, value: "-1" });
  const { data: votes } = await owner.from("answer_votes").select("value").eq("answer_id", a);
  expect(votes).toEqual([{ value: -1 }]);
  await act(owner, "question_vote", { question: q, value: "1" });
  await act(owner, "question_vote", { question: q, value: "0" });
  await act(outsider, "question_create", { title: "Tuja objava", body: "Ne sme delovati", tags: [] }, true);
  expect((await outsider.from("questions").select("id").eq("id", q)).data).toEqual([]);
  await admin.from("answers").delete().eq("id", a).throwOnError();
  expect((await owner.from("questions").select("accepted_answer_id").eq("id", q).single()).data?.accepted_answer_id).toBeNull();
  await page.goto("/sl/login");
  await page.getByLabel("E-pošta", { exact: true }).fill(people[0].email);
  await page.getByLabel("Geslo", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto(`/sl/groups/${groupId}/discussion?tab=questions`);
  await expect(page.getByRole("heading", { name: "Kako deluje zanka?" })).toBeVisible();
  await page.getByLabel("Iskanje").fill("Python");
  await expect(page.getByRole("heading", { name: "Drugo vprašanje" })).toHaveCount(0);
  await page.getByText("Novo vprašanje", { exact: true }).click();
  const questionForm = page.locator("form").filter({ has: page.getByRole("button", { name: "Objavi vprašanje" }) });
  await questionForm.getByLabel("Naslov", { exact: true }).fill("Vprašanje iz vmesnika");
  await questionForm.getByLabel("Vsebina", { exact: true }).fill("Opis vprašanja za skupino.");
  await questionForm.getByLabel("Oznake", { exact: true }).fill("test, učenje");
  await questionForm.getByRole("button", { name: "Objavi vprašanje" }).click();
  await page.getByLabel("Iskanje").fill("Vprašanje iz vmesnika");
  const card = page.locator("article").filter({ has: page.getByRole("heading", { name: "Vprašanje iz vmesnika" }) });
  await expect(card).toBeVisible();
  await card.getByLabel("Napiši odgovor").fill("Odgovor iz vmesnika.");
  await card.getByRole("button", { name: "Objavi odgovor" }).click();
  await expect(card.locator("p").getByText("Odgovor iz vmesnika.")).toBeVisible();
  await card.getByRole("button", { name: "Sprejmi odgovor" }).click();
  await expect(card.getByText("Sprejet odgovor")).toBeVisible();
  await page.getByRole("link", { name: "Ankete", exact: true }).click();
  await page.getByText("Nova anketa", { exact: true }).click();
  const pollForm = page.locator("form").filter({ has: page.getByRole("button", { name: "Objavi anketo" }) });
  await pollForm.getByLabel("Vprašanje ankete").fill("Katero gradivo?");
  await pollForm.getByLabel("Rok glasovanja").fill("2099-12-26T12:00");
  await pollForm.getByLabel("Možnost 1").fill("Zapiski");
  await pollForm.getByLabel("Možnost 2").fill("Prosojnice");
  await pollForm.getByRole("button", { name: "Objavi anketo" }).click();
  const pollCard = page.locator("article").filter({ has: page.getByRole("heading", { name: "Katero gradivo?" }) });
  await expect(pollCard).toBeVisible();
  await pollCard.getByRole("radio", { name: /Zapiski/ }).check();
  await pollCard.getByRole("button", { name: "Shrani glas" }).click();
  await expect(pollCard.getByRole("radio", { name: /Zapiski/ })).toBeChecked();
});
