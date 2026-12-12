import { test, expect } from "@playwright/test";

test("account forms render with usable submit controls", async ({ page }) => {
  await page.goto("/sl/login");
  await expect(page.getByRole("heading", { name: "Prijava", exact: true })).toBeVisible();
  await expect(page.locator("form")).toHaveAttribute("method", /^post$/i);
  await expect(page.getByLabel("Geslo", { exact: true })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Prijava", exact: true })).toBeEnabled();
  await expect.poll(() => page.locator('form input[type="hidden"]').count()).toBeGreaterThan(0);
});

test("Slovenian default, English route and accessible registration validation", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/sl\/login/);
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
  await page.goto("/sl/register");
  await page.getByLabel("Ime in priimek", { exact: true }).fill("Testni Uporabnik");
  await page.getByRole("button", { name: "Nadaljuj", exact: true }).click();
  await page.getByLabel("Univerza", { exact: true }).selectOption({ label: "Univerza v Mariboru" });
  await page.getByLabel("Fakulteta", { exact: true }).selectOption("10000000-0000-4000-8000-000000000001");
  await page.getByLabel("Študijski program", { exact: true }).selectOption("20000000-0000-4000-8000-000000000001");
  const firstYear = page.locator("details").filter({
    has: page.locator("summary", { hasText: "1. letnik" }),
  });
  await expect(firstYear).not.toHaveAttribute("open", "");
  await firstYear.locator("summary").click();
  await expect(firstYear).toHaveAttribute("open", "");
  await page.getByLabel("E-pošta", { exact: true }).fill("not-an-email");
  await page.getByLabel("Geslo", { exact: true }).fill("StrongTest123!");
  await page.getByRole("button", { name: "Ustvari račun", exact: true }).click();
  await expect(page).toHaveURL(/\/sl\/register/);
  await expect(page.getByLabel("E-pošta", { exact: true })).toHaveJSProperty("validity.typeMismatch", true);
  expect((await page.request.get("/api/avatar")).status()).toBe(401);
  expect((await page.request.post("/api/avatar")).status()).toBe(401);
});

test("mobile layout stays within viewport and supports a dark theme", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sl/login");
  await expect(page.getByRole("button", { name: "Prijava", exact: true })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
  await page.getByRole("button", { name: "Preklopi svetel/temen videz" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
});
