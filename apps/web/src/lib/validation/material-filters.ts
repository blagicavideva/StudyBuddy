import { z } from "zod";
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const time = Date.parse(value + "T00:00:00Z");
    return (
      Number(value.slice(0, 4)) >= 1 &&
      !Number.isNaN(time) &&
      new Date(time).toISOString().slice(0, 10) === value
    );
  });
export const materialFiltersSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  kind: z.enum(["all", "note", "pdf", "image", "link"]).catch("all"),
  topic: z.string().trim().max(100).catch(""),
  year: z.coerce.number().int().min(1).max(8).optional().catch(undefined),
  sort: z.enum(["newest", "oldest", "alphabetical"]).catch("newest"),
  from: day.optional().catch(undefined),
  to: day.optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10000).catch(1),
});
