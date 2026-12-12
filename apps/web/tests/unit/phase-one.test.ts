import { describe, it, expect } from "vitest";
import { loginSchema, registerSchema, profileSchema } from "../../src/lib/validation/auth";
import { detectFileType, limitedFormData, MAX_FILE_BYTES } from "../../src/lib/validation/files";
import sl from "../../messages/sl.json";
import en from "../../messages/en.json";
function keys(value: object, prefix = ""): string[] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === "object" && child !== null
      ? keys(child, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}
describe("phase 1", () => {
  it("rejects weak passwords for new accounts while allowing existing login passwords", () => {
    expect(
      registerSchema.safeParse({
        email: "test@example.com",
        password: "weak",
        displayName: "Test Student",
      }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        email: "test@example.com",
        password: "Strongpass12",
        displayName: "Test Student",
      }).success,
    ).toBe(true);
    expect(loginSchema.safeParse({ email: "test@example.com", password: "legacy" }).success).toBe(
      true,
    );
  });
  it("requires a faculty when a programme is selected", () => {
    expect(
      profileSchema.safeParse({
        displayName: "Test",
        facultyId: null,
        programId: "20000000-0000-4000-8000-000000000001",
        studyYear: 1,
        subjectIds: [],
        meetingMode: "either",
        studyStyle: "either",
      }).success,
    ).toBe(false);
  });
  it("recognises file contents and rejects HTML disguised as an image", () => {
    expect(detectFileType(new TextEncoder().encode("<html>bad</html>"))).toBe(null);
    expect(
      detectFileType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.mime,
    ).toBe("image/png");
    expect(detectFileType(new TextEncoder().encode("%PDF-1.7"))?.mime).toBe("application/pdf");
  });
  it("rejects oversized uploads before reading the body", async () => {
    const request = new Request("http://localhost/upload", {
      method: "POST",
      body: "x",
      headers: { "content-length": String(MAX_FILE_BYTES + 100000) },
    });
    await expect(limitedFormData(request)).rejects.toThrow("fileSize");
  });
  it("keeps Slovenian and English translation keys in sync", () => {
    expect(keys(sl).sort()).toEqual(keys(en).sort());
  });
});
