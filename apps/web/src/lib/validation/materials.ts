import { z } from "zod";
export const httpUrl = z
  .url()
  .refine((value) => ["http:", "https:"].includes(new URL(value).protocol));
export const materialMetadataSchema = z.object({
  groupId: z.uuid(),
  title: z.string().trim().min(3).max(120),
  topic: z.string().max(100),
  studyYear: z.number().int().min(1).max(8).nullable(),
});
export const textMaterialSchema = materialMetadataSchema
  .extend({
    kind: z.enum(["note", "link"]),
    content: z.string().max(60000),
    resourceUrl: z.string().max(2000),
  })
  .superRefine((value, ctx) => {
    if (value.kind === "note" && !value.content.trim())
      ctx.addIssue({ code: "custom", path: ["content"], message: "required" });
    if (value.kind === "link" && !httpUrl.safeParse(value.resourceUrl).success)
      ctx.addIssue({ code: "custom", path: ["resourceUrl"], message: "url" });
  });
export const personalNoteSchema = z.object({
  id: z.uuid().optional(),
  title: z.string().trim().min(3).max(120),
  content: z.string().max(60000),
  subjectId: z.uuid().nullable(),
});
