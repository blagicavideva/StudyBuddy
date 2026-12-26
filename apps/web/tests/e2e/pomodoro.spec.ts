import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { persistSession: false } },
);
const email = `pomodoro-${randomUUID()}@e2e.studybuddy.test`,
  password = `Testa1-${randomUUID()}`;
let userId: string, subjectId: string;
test.beforeAll(async () => {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: "Pomodoro Test", locale: "sl" },
  });
  if (error || !data.user) throw error ?? new Error("No test user");
  userId = data.user.id;
  const subject = await admin.from("subjects").select("id").limit(1).single();
  if (subject.error) throw subject.error;
  subjectId = subject.data.id;
  const selected = await admin
    .from("user_subjects")
    .insert({ user_id: userId, subject_id: subjectId });
  if (selected.error) throw selected.error;
});
test.afterAll(async () => {
  if (userId) await admin.auth.admin.deleteUser(userId);
});

test("Pomodoro survives reloads, excludes pauses and breaks, and saves private statistics once", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sl/login");
  await page.getByLabel("E-pošta", { exact: true }).fill(email);
  await page.getByLabel("Geslo", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
  await expect(page).toHaveURL(/\/sl\/dashboard/);
  await page.goto("/sl/pomodoro");
  await expect(
    page.getByRole("heading", { name: "Pomodoro in statistika učenja", exact: true }),
  ).toBeVisible();
  const timer = page.getByRole("timer");
  await expect(timer).toHaveText("25:00");
  await page.getByLabel("Učenje (minute)", { exact: true }).fill("1");
  await page.getByLabel("Kratek odmor (minute)", { exact: true }).fill("1");
  await page.getByRole("button", { name: "Shrani nastavitve", exact: true }).click();
  await expect(page.getByText("Nastavitve so shranjene.", { exact: true })).toBeVisible();
  await page.getByLabel("Predmet", { exact: true }).selectOption(subjectId, { timeout: 10000 });
  // Keep browser timers running for hydration while controlling Date.now().
  // CI load must not consume extra seconds between test actions.
  let clockNow = await page.evaluate(() => Date.now());
  await page.clock.setFixedTime(clockNow);
  const advance = async (ms: number) => {
    clockNow += ms;
    await page.clock.setFixedTime(clockNow);
  };
  await page.getByRole("button", { name: "Začni učenje", exact: true }).click();
  await advance(10000);
  await expect(timer).toHaveText("00:50");
  await page.reload();
  await expect(timer).toHaveText("00:50");
  await advance(10000);
  await page.getByRole("button", { name: "Premor", exact: true }).click();
  await expect(timer).toHaveText("00:40");
  await advance(300000);
  await page.reload();
  await expect(timer).toHaveText("00:40");
  await page.getByRole("button", { name: "Nadaljuj", exact: true }).click();
  await advance(40000);
  await expect(page.getByText(/Učni cikel je končan!/)).toBeVisible();
  await expect(page.getByTestId("completed-cycles")).toHaveText("1");
  await page.getByRole("button", { name: "Začni odmor", exact: true }).click();
  await advance(60000);
  await expect(page.getByText(/Odmor je končan!/)).toBeVisible();
  await expect(page.getByTestId("completed-cycles")).toHaveText("1");
  await page.getByRole("button", { name: "Začni učenje", exact: true }).click();
  await advance(10000);
  await page.getByRole("button", { name: "Ponastavi", exact: true }).click();
  await expect
    .poll(async () => {
      const { data, error } = await admin
        .from("pomodoro_sessions")
        .select("id")
        .eq("user_id", userId);
      if (error) throw error;
      return data.length;
    })
    .toBe(3);
  const rows = await admin
    .from("pomodoro_sessions")
    .select("kind,duration_seconds,completed,active_intervals")
    .eq("user_id", userId);
  if (rows.error) throw rows.error;
  const focus = rows.data.filter((row) => row.kind === "focus");
  expect(focus).toHaveLength(2);
  expect(focus.find((row) => row.completed)?.duration_seconds).toBe(60);
  expect(focus.find((row) => !row.completed)?.duration_seconds).toBeGreaterThanOrEqual(10);
  expect(focus.find((row) => !row.completed)?.duration_seconds).toBeLessThan(15);
  await expect.poll(() => page.evaluate(id => {
    const raw = localStorage.getItem(`studybuddy:pomodoro:v1:${id}`);
    return raw ? JSON.parse(raw).pending.length : -1;
  }, userId)).toBe(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Pomodoro in statistika učenja", exact: true })).toBeVisible();
  await expect(timer).toBeVisible();
  await expect(page.getByTestId("completed-cycles")).toHaveText("1");
  expect(
    (await admin.from("pomodoro_sessions").select("id").eq("user_id", userId)).data,
  ).toHaveLength(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await page.screenshot({ path: test.info().outputPath("pomodoro-mobile.png"), fullPage: true });
});
