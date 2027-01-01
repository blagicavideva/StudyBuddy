import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { downloadBridge } from "../../../mobile/lib/web-download-bridge";
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
type TestUser = { id: string; email: string };
let owner: TestUser, member: TestUser;
const password = "StrongTest123!";
const created: string[] = [];
const groups: string[] = [];

test.beforeEach(async () => {
  for (const name of ["E2E Owner", "E2E Member"]) {
    const email = `group-${randomUUID()}@e2e.studybuddy.test`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: name, locale: "sl" },
    });
    if (error || !data.user) throw error ?? new Error("No test user");
    created.push(data.user.id);
    const person = { id: data.user.id, email };
    if (name.endsWith("Owner")) owner = person;
    else member = person;
  }
});
test.afterEach(async () => {
  for (const id of groups) {
    const { data } = await admin.from("materials").select("storage_path").eq("group_id", id);
    const paths = data?.flatMap((row) => (row.storage_path ? [row.storage_path] : [])) ?? [];
    if (paths.length) await admin.storage.from("materials").remove(paths);
    await admin.from("groups").delete().eq("id", id);
  }
  for (const id of created) await admin.auth.admin.deleteUser(id);
  groups.length = 0;
  created.length = 0;
});
async function login(page: Page, user: TestUser, path = "/sl/login") {
  await page.goto(path);
  await page.getByLabel("E-pošta", { exact: true }).fill(user.email);
  await page.getByLabel("Geslo", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Prijava", exact: true }).click();
}
async function createGroup(page: Page) {
  await login(page, owner);
  await expect(page).toHaveURL(/\/sl\/dashboard/);
  await page.goto("/sl/groups");
  await page.getByRole("button", { name: "Ustvari skupino", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const name = `E2E group ${randomUUID()}`;
  await page.getByRole("dialog").getByLabel("Ime skupine", { exact: true }).fill(name);
  await page.getByRole("dialog")
    .getByLabel("Predmet", { exact: true })
    .selectOption("30000000-0000-4000-8000-000000000001");
  await page.getByRole("dialog").getByRole("button", { name: "Ustvari skupino", exact: true }).click();
  await expect(page).toHaveURL(/\/sl\/groups\/[a-f0-9-]{36}$/);
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  groups.push(id);
  return { id, name };
}
function pdfFixture(padding = 0) {
  const content = "BT /F1 14 Tf 50 750 Td (StudyBuddy PDF test) Tj ET\n" + " ".repeat(padding);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}endstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let text = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(text));
    text += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xref = Buffer.byteLength(text);
  text += `xref\n0 6\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)
    .join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(text);
}

test("messages, events and a restored login work for two real authenticated users", async ({ page, browser, baseURL }) => {
  test.setTimeout(150000);
  const group = await createGroup(page);
  await page.getByRole("button", { name: "Ustvari povabilo", exact: true }).click();
  const code = await page.getByLabel("Povabilna koda", { exact: true }).inputValue();
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } });
  try {
    const other = await context.newPage();
    await login(other, member, `/sl/join?code=${code}`);
    await other.getByRole("button", { name: "Pridruži se", exact: true }).click();
    await expect(other).toHaveURL(new RegExp(`/sl/groups/${group.id}$`));

    await page.getByRole("button", { name: "Klepet", exact: true }).click();
    await page.getByLabel("Sporočilo", { exact: true }).fill("Sporočilo za drugega člana.");
    await page.getByRole("button", { name: "Pošlji", exact: true }).click();
    await expect(page.getByText("Sporočilo za drugega člana.", { exact: true })).toBeVisible();
    await other.reload();
    await other.getByRole("button", { name: "Klepet", exact: true }).click();
    await expect(other.getByText("Sporočilo za drugega člana.", { exact: true })).toBeVisible();
    await other.getByLabel("Sporočilo", { exact: true }).fill("Odgovor iz mobilnega pogleda.");
    await other.getByRole("button", { name: "Pošlji", exact: true }).click();
    await expect(other.getByText("Odgovor iz mobilnega pogleda.", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Koledar", exact: true }).click();
    await page.getByRole("button", { name: "Dodaj termin", exact: true }).click();
    const form = page.locator("form").filter({ has: page.getByRole("button", { name: "Shrani termin", exact: true }) });
    const date = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16);
    await form.getByLabel("Naslov", { exact: true }).fill("Skupno učenje prototipa");
    await form.getByLabel("Začetek", { exact: true }).fill(date);
    await form.getByLabel("Lokacija", { exact: true }).fill("Knjižnica");
    await form.getByRole("button", { name: "Shrani termin", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Skupno učenje prototipa", exact: true })).toBeVisible();
    await other.reload();
    await expect(other.getByRole("heading", { name: "Skupno učenje prototipa", exact: true })).toBeVisible();
    await expect(other.getByRole("button", { name: "Shrani termin", exact: true })).toHaveCount(0);

    const restored = await browser.newContext({ baseURL, storageState: await context.storageState() });
    try {
      const restoredPage = await restored.newPage();
      await restoredPage.goto(`/sl/groups/${group.id}`);
      await expect(restoredPage.getByRole("heading", { name: group.name, exact: true })).toBeVisible();
      await restoredPage.goto("/sl/settings");
      await restoredPage.getByRole("main").getByRole("button", { name: "Odjava", exact: true }).click();
      await expect(restoredPage).toHaveURL(/\/sl\/login/);
      await restoredPage.goto("/sl/profile");
      await expect(restoredPage).toHaveURL(/\/sl\/login/);
    } finally { await restored.close(); }
  } finally { await context.close(); }
});

test("join a private group through an invitation after signing in", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(120000);
  const group = await createGroup(page);
  await page.getByRole("button", { name: "Ustvari povabilo", exact: true }).click();
  const code = await page.getByLabel("Povabilna koda", { exact: true }).inputValue();
  expect(code).toMatch(/^[A-F0-9]{24}$/);
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } });
  const other = await context.newPage();
  try {
    await login(other, member, `/sl/join?code=${code}`);
    await expect(other).toHaveURL(/\/sl\/join\?code=/);
    await other.getByRole("button", { name: "Pridruži se", exact: true }).click();
    await expect(other).toHaveURL(new RegExp(`/sl/groups/${group.id}$`));
    await expect(other.getByRole("heading", { name: group.name, exact: true })).toBeVisible();
    await expect(other.getByRole("button", { name: "Ustvari povabilo", exact: true })).toHaveCount(
      0,
    );
    expect(await other.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
    await page.reload();
    await expect(page.getByText("E2E Member", { exact: true })).toBeVisible();
    other.once("dialog", (dialog) => dialog.accept());
    await other.getByRole("button", { name: "Zapusti skupino", exact: true }).click();
    await expect(other).toHaveURL(/\/sl\/groups$/);
    await page.getByRole("button", { name: "Ustvari povabilo", exact: true }).click();
    const revokedCode = await page.getByLabel("Povabilna koda", { exact: true }).inputValue();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Prekliči povabilo", exact: true }).first().click();
    await expect(page.getByRole("status")).toContainText("Povabilo je preklicano");
    expect(revokedCode).toMatch(/^[A-F0-9]{24}$/);
  } finally {
    await context.close();
  }
});

test("publish and preview a PDF, filter materials and save to a private library", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(120000);
  const group = await createGroup(page);
  await page.getByRole("button", { name: "Dodaj gradivo", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Datoteka", exact: true }).click();
  const form = page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: "Naloži datoteko", exact: true }) });
  await form.getByLabel("Naslov", { exact: true }).fill("Priprava na kolokvij PDF");
  await form.getByLabel("Tema", { exact: true }).fill("Osnove");
  await form.getByLabel("Letnik", { exact: true }).selectOption("3");
  await form
    .getByLabel("Datoteka", { exact: true })
    .setInputFiles({ name: "notes.pdf", mimeType: "application/pdf", buffer: pdfFixture(5 * 1024 * 1024) });
  const uploaded = page.waitForResponse(response =>
    new URL(response.url()).pathname === "/api/materials/complete" && response.request().method() === "POST");
  await form.getByRole("button", { name: "Naloži datoteko", exact: true }).click();
  expect((await uploaded).status()).toBe(201);
  // A fresh dev server compiles the material page on its first visit.
  await expect(page).toHaveURL(/\/sl\/materials\/[a-f0-9-]{36}$/, { timeout: 30000 });
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  await expect(
    page.getByRole("heading", { name: "Priprava na kolokvij PDF", exact: true }),
  ).toBeVisible();
  const response = await page.request.get(`/api/materials/${id}/file?download=1`);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/pdf");
  expect((await response.body()).toString().startsWith("%PDF-")).toBe(true);
  await expect(page.locator("iframe")).toBeVisible();
  // The dev server keeps a live connection open; the PDF response was checked above.
  await page.screenshot({ path: test.info().outputPath("pdf-preview.png"), fullPage: true });
  // Exercise the same authenticated download script used by the Expo wrapper.
  // Device-specific saving/sharing still needs a physical-phone check.
  await page.evaluate(() => {
    Reflect.set(window, "ReactNativeWebView", {
      postMessage(data: string) { Reflect.set(window, "__nativeDownload", JSON.parse(data)); },
    });
  });
  await page.evaluate(downloadBridge(new URL(baseURL!).origin));
  await page.getByRole("link", { name: "Prenesi", exact: true }).click();
  await expect.poll(() => page.evaluate(() => Reflect.get(window, "__nativeDownload")?.type)).toBe("file");
  const nativeDownload = await page.evaluate(() => Reflect.get(window, "__nativeDownload")) as { mime: string; base64: string };
  expect(nativeDownload.mime).toBe("application/pdf");
  expect(Buffer.from(nativeDownload.base64, "base64")).toEqual(pdfFixture(5 * 1024 * 1024));
  const invalidFile = await page.request.post("/api/materials", {
    multipart: {
      groupId: group.id,
      title: "Disguised HTML",
      topic: "",
      studyYear: "",
      file: {
        name: "fake.png",
        mimeType: "image/png",
        buffer: Buffer.from("<html>not an image</html>"),
      },
    },
  });
  expect(invalidFile.status()).toBe(400);
  expect((await invalidFile.json()).error).toBe("fileType");
  const oversized = await page.request.post("/api/materials", {
    multipart: {
      groupId: group.id,
      title: "Oversized file",
      topic: "",
      studyYear: "",
      file: {
        name: "large.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.alloc(10 * 1024 * 1024 + 1),
      },
    },
  });
  expect(oversized.status()).toBe(400);
  expect((await oversized.json()).error).toBe("fileSize");
  await page.getByRole("button", { name: "Shrani v knjižnico", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Odstrani iz knjižnice", exact: true }),
  ).toBeVisible();
  await page.goto("/sl/library");
  await expect(
    page.getByRole("link", { name: "Priprava na kolokvij PDF", exact: true }),
  ).toBeVisible();
  await page.goto(`/sl/groups/${group.id}?kind=pdf&year=3&topic=Osnove&q=kolokvij`);
  await expect(
    page.getByRole("link", { name: "Priprava na kolokvij PDF", exact: true }),
  ).toBeVisible();
  const context = await browser.newContext({ baseURL });
  const other = await context.newPage();
  try {
    await login(other, member);
    await expect(other).toHaveURL(/\/sl\/dashboard/);
    expect((await other.request.get(`/api/materials/${id}/file`)).status()).toBe(404);
  } finally {
    await context.close();
  }
  await page.goto("/sl/library/notes/new");
  await page.getByLabel("Naslov", { exact: true }).fill("Moji zasebni zapiski");
  await page.getByLabel("Vsebina", { exact: true }).fill("# Moj načrt\nZasebna vsebina.");
  await page.getByRole("button", { name: "Shrani spremembe", exact: true }).click();
  await expect(page).toHaveURL(/\/sl\/library$/);
  await expect(
    page.getByRole("heading", { name: "Moji zasebni zapiski", exact: true }),
  ).toBeVisible();
  const noteCard = page
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Moji zasebni zapiski", exact: true }) });
  await noteCard.getByRole("link", { name: "Uredi", exact: true }).click();
  await page.getByLabel("Naslov", { exact: true }).fill("Posodobljen zasebni zapisek");
  await page.getByRole("button", { name: "Shrani spremembe", exact: true }).click();
  await expect(page).toHaveURL(/\/sl\/library$/);
  const updatedCard = page.locator("article").filter({
    has: page.getByRole("heading", { name: "Posodobljen zasebni zapisek", exact: true }),
  });
  page.once("dialog", (dialog) => dialog.accept());
  await updatedCard.getByRole("button", { name: "Izbriši", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Posodobljen zasebni zapisek", exact: true }),
  ).toHaveCount(0);
});
