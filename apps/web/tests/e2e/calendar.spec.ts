import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const password = `Testa1-${randomUUID()}`;
const users: { id: string; email: string }[] = [];
let groupId: string | undefined;

test.beforeAll(async () => {
  for (const name of ["Calendar Owner", "Calendar Other"]) {
    const email = `calendar-${randomUUID()}@e2e.studybuddy.test`;
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: name, locale: "sl" } });
    if (error || !data.user) throw error ?? new Error("No test user");
    users.push({ id: data.user.id, email });
  }
});
test.afterAll(async () => {
  if (groupId) await admin.from("groups").delete().eq("id", groupId);
  for (const user of users) await admin.auth.admin.deleteUser(user.id);
});
test("calendar combines group obligations and private events with owner-only editing", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/sl/login");
  await page.getByLabel("E-pošta", { exact: true }).fill(users[0].email);
  await page.getByLabel("Geslo", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto("/sl/groups/new");
  await page.getByLabel("Ime skupine", { exact: true }).fill(`Calendar ${randomUUID()}`);
  await page.getByLabel("Predmet", { exact: true }).selectOption("30000000-0000-4000-8000-000000000001");
  await page.getByRole("button", { name: "Ustvari skupino", exact: true }).click();
  await expect(page).toHaveURL(/\/groups\/[a-f0-9-]{36}$/);
  groupId = page.url().split("/").at(-1)!;
  const event = await admin.from("group_events").insert({ group_id: groupId, creator_id: users[0].id, title: "Skupinski seminar", starts_at: "2026-12-26T09:00:00Z" });
  const task = await admin.from("group_tasks").insert({ group_id: groupId, creator_id: users[0].id, title: "Rok za nalogo", due_at: "2026-12-26T12:00:00Z" });
  if (event.error || task.error) throw event.error ?? task.error;
  await page.goto("/sl/calendar?date=2026-12-26&view=month");
  await expect(page.getByRole("link", { name: "Skupinski seminar" })).toBeVisible();
  await page.getByRole("link", { name: "Teden", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Rok za nalogo" })).toBeVisible();
  await page.getByRole("link", { name: "Dan", exact: true }).click();
  await page.getByRole("button", { name: /Dodaj termin za.*26/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const form = page.locator("form").filter({ has: page.getByRole("button", { name: "Shrani termin", exact: true }) });
  await form.getByLabel("Naslov", { exact: true }).fill("Osebno učenje");
  await form.getByRole("button", { name: "Shrani termin" }).click();
  await expect(page.getByRole("heading", { name: "Osebno učenje" })).toBeVisible();
  const { data: rows } = await admin.from("personal_calendar_events").select("id").eq("user_id", users[0].id);
  expect(rows).toHaveLength(1);
  const other = createClient(url, publicKey, { auth: { persistSession: false } });
  const login = await other.auth.signInWithPassword({ email: users[1].email, password });
  if (login.error) throw login.error;
  const hidden = await other.from("personal_calendar_events").select("id").eq("id", rows![0].id);
  expect(hidden.data).toEqual([]);
  const denied = await other.from("personal_calendar_events").update({ title: "Tuji termin" }).eq("id", rows![0].id).select("id");
  expect(denied.data).toEqual([]);
  await page.locator("article").filter({ has: page.getByRole("heading", { name: "Osebno učenje" }) }).getByText("Uredi termin").click();
  const edit = page.locator("article").filter({ has: page.getByRole("heading", { name: "Osebno učenje" }) });
  await edit.getByLabel("Naslov", { exact: true }).fill("Urejeno učenje");
  await edit.getByRole("button", { name: "Shrani termin" }).click();
  await expect(page.getByRole("heading", { name: "Urejeno učenje" })).toBeVisible();
  const updated = page.locator("article").filter({ has: page.getByRole("heading", { name: "Urejeno učenje" }) });
  if (!(await updated.locator("details").evaluate(element => (element as HTMLDetailsElement).open)))
    await updated.getByText("Uredi termin").click();
  page.once("dialog", dialog => dialog.accept());
  await updated.getByRole("button", { name: "Izbriši termin" }).click();
  await expect(page.getByRole("heading", { name: "Urejeno učenje" })).toHaveCount(0);
});
