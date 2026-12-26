import { test, expect, type APIRequestContext } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const email = `student-${randomUUID()}@e2e.studybuddy.test`;
const password = "StrongTest123!";

async function emailLink(request: APIRequestContext, kind: "signup" | "recovery") {
  let link = "";
  await expect
    .poll(
      async () => {
        const listing = await (await request.get("http://127.0.0.1:54324/api/v1/messages")).json();
        const messages = listing.messages ?? [];
        for (const message of messages) {
          if (!message.To?.some((recipient: { Address: string }) => recipient.Address === email))
            continue;
          const detail = await (
            await request.get(`http://127.0.0.1:54324/api/v1/message/${message.ID}`)
          ).json();
          const text = `${detail.HTML ?? ""} ${detail.Text ?? ""}`.replaceAll("&amp;", "&");
          const urls = text.match(/https?:\/\/[^\s"<>]+/g) ?? [];
          link =
            urls.find(
              (url: string) => url.includes("/auth/v1/verify") && url.includes(`type=${kind}`),
            ) ?? "";
          if (link) return true;
        }
        return false;
      },
      { timeout: 30000 },
    )
    .toBe(true);
  // Catch a developer LAN URL before navigation times out on the CI runner.
  expect(new URL(link).origin, "Auth email must use the configured Supabase origin")
    .toBe(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin);
  return link;
}

test.afterAll(async () => {
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
  );
  const { data } = await admin.auth.admin.listUsers();
  const user = data.users.find((u) => u.email === email);
  if (user) {
    const { data: objects } = await admin.storage.from("avatars").list(user.id);
    if (objects?.length)
      await admin.storage.from("avatars").remove(objects.map((file) => `${user.id}/${file.name}`));
    await admin.auth.admin.deleteUser(user.id);
  }
});

test("register, confirm email, edit profile, switch language and reset password", async ({
  page,
  request,
}) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sl/profile");
  await expect(page).toHaveURL(/\/sl\/login/);
  await page.goto("/sl/register");
  await page.getByLabel("Ime in priimek", { exact: true }).fill("Testna Študentka");
  await page.getByRole("button", { name: "Nadaljuj", exact: true }).click();
  await page.getByLabel("Univerza", { exact: true }).selectOption({ label: "Univerza v Mariboru" });
  await page.getByLabel("Fakulteta", { exact: true }).selectOption("10000000-0000-4000-8000-000000000001");
  await page.getByLabel("Študijski program", { exact: true }).selectOption("20000000-0000-4000-8000-000000000001");
  await page.getByLabel("E-pošta", { exact: true }).fill(email);
  await page.getByLabel("Geslo", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ustvari račun", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Preveri svoj e-poštni predal");
  const confirmation = await emailLink(request, "signup");
  expect(new URL(confirmation).searchParams.get("redirect_to")).toContain("/auth/callback");
  await page.goto(confirmation);
  await expect(page).toHaveURL(/\/sl\/dashboard/, { timeout: 30000 });
  await expect(page.getByRole("heading", { name: "Živjo, Testna!" })).toBeVisible();
  await page.goto("/sl/groups");
  await expect(page.locator('a[href^="/sl/groups/"]:not([href="/sl/groups/new"])')).toHaveCount(0);
  await page.goto("/sl/profile");
  await expect(page.getByRole("heading", { name: "Testna Študentka", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Uredi profil", exact: true }).click();
  await expect(page).toHaveURL(/\/sl\/profile\/edit$/);
  await page
    .getByLabel("Fakulteta", { exact: true })
    .selectOption("10000000-0000-4000-8000-000000000001");
  await page
    .getByLabel("Študijski program", { exact: true })
    .selectOption("20000000-0000-4000-8000-000000000001");
  await page.getByLabel("Letnik", { exact: true }).selectOption("3");
  await page.locator("details").filter({ has: page.getByLabel("Reševanje problemov s programiranjem", { exact: true }) }).locator("summary").click();
  await page.getByLabel("Reševanje problemov s programiranjem", { exact: true }).check();
  await page.getByRole("button", { name: "Shrani spremembe" }).click();
  await expect(page.getByRole("status")).toHaveText("Profil je shranjen.");
  await page.reload();
  await expect(page.getByLabel("Letnik", { exact: true })).toHaveValue("3");
  await expect(page.getByLabel("Reševanje problemov s programiranjem", { exact: true })).toBeChecked();
  const avatarInput = page.getByLabel("Naloži sliko");
  // setInputFiles does not wait for enabled controls. Wait for the upload
  // handler to be hydrated instead of changing an inert server-rendered input.
  await expect(avatarInput).toBeEnabled();
  const avatarUploaded = page.waitForResponse(response =>
    new URL(response.url()).pathname === "/api/avatar" && response.request().method() === "POST");
  await avatarInput.setInputFiles({
    name: "avatar.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  const avatarResponse = await avatarUploaded;
  expect(avatarResponse.status(), await avatarResponse.text()).toBe(200);
  await expect(page.getByRole("status")).toHaveText("Profilna slika je shranjena.");
  const storedAvatar = await page.request.get("/api/avatar");
  expect(storedAvatar.status()).toBe(200);
  expect(storedAvatar.headers()["content-type"]).toBe("image/png");
  await page.goto("/sl/settings");
  const scriptWarnings: string[] = [];
  page.on("console", message => {
    if (/encountered a script tag|consider using a template tag/i.test(message.text())) scriptWarnings.push(message.text());
  });
  await page.getByLabel("Jezik aplikacije").selectOption("en");
  await expect(page).toHaveURL(/\/en\/settings/);
  await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
  expect(scriptWarnings).toEqual([]);
  await page.getByRole("main").getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/en\/login/);
  await page.goto("/en/reset-password");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Reset password", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("If an account exists");
  await page.goto(await emailLink(request, "recovery"));
  await expect(page).toHaveURL(/\/en\/update-password/);
  await page.getByLabel("New password", { exact: true }).fill("ChangedTest123!");
  await page.getByRole("button", { name: "Save new password", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Your password has been updated");
  await page.goto("/en/settings");
  await page.getByRole("main").getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("ChangedTest123!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/dashboard/);
});
