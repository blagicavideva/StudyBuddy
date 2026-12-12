import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { groupSchema, joinSchema } from "../../src/lib/validation/groups";
import { textMaterialSchema } from "../../src/lib/validation/materials";
import { materialFiltersSchema } from "../../src/lib/validation/material-filters";
import { safeNext } from "../../src/lib/safe-next";
import { Markdown } from "../../src/components/markdown";
describe("groups and materials", () => {
  it("requires a real subject and valid invite code", () => {
    const group = {
      name: "Study group",
      subjectId: "40000000-0000-4000-8000-000000000001",
      description: "",
      meetingMode: "either" as const,
      studyStyle: "either" as const,
    };
    expect(
      groupSchema.safeParse({
        ...group,
        subjectId: "fake",
      }).success,
    ).toBe(false);
    expect(groupSchema.safeParse({ ...group, visibility: "public" }).success).toBe(true);
    expect(joinSchema.safeParse({}).success).toBe(false);
    expect(joinSchema.safeParse({ code: "not-a-real-code" }).success).toBe(false);
    expect(joinSchema.safeParse({ code: "A".repeat(24) }).success).toBe(true);
  });
  it("rejects unsafe material links and empty notes", () => {
    const base = {
      groupId: "40000000-0000-4000-8000-000000000001",
      title: "Valid title",
      topic: "",
      studyYear: null,
      content: "",
    };
    expect(
      textMaterialSchema.safeParse({ ...base, kind: "link", resourceUrl: "javascript:alert(1)" })
        .success,
    ).toBe(false);
    expect(textMaterialSchema.safeParse({ ...base, kind: "note", resourceUrl: "" }).success).toBe(
      false,
    );
    expect(
      textMaterialSchema.safeParse({ ...base, kind: "link", resourceUrl: "https://example.com" })
        .success,
    ).toBe(true);
  });
  it("only accepts known sorts and calendar dates", () => {
    const filters = materialFiltersSchema.parse({
      sort: "unsafe_column",
      from: "2026-02-31",
      page: "-1",
    });
    expect(filters.sort).toBe("newest");
    expect(filters.from).toBeUndefined();
    expect(filters.page).toBe(1);
  });
  it("preserves invite destinations without accepting external redirects", () => {
    expect(safeNext("/join?code=ABC")).toBe("/join?code=ABC");
    for (const input of [
      "//evil.example",
      "https://evil.example",
      "/groups/../../api/private",
      "/\\evil.example",
    ])
      expect(safeNext(input)).toBe("/dashboard");
  });
  it("renders Markdown without HTML scripts or unsafe links", () => {
    const html = renderToStaticMarkup(
      <Markdown>
        {
          "# Hello\n<script>alert(1)</script>\n\n[bad](javascript:alert(1))\n![tracking](https://example.com/pixel.png)"
        }
      </Markdown>,
    );
    expect(html).toContain("Hello");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("<img");
  });
});
