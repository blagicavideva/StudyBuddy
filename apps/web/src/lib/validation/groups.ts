import { z } from "zod";
export const groupSchema = z.object({
  name: z.string().trim().min(3).max(80),
  subjectId: z.uuid(),
  description: z.string().max(1000),
  meetingMode: z.enum(["in_person", "remote", "either"]),
  studyStyle: z.enum(["quiet", "discussion", "either"]),
});
export const groupSettingsSchema = groupSchema
  .omit({ subjectId: true })
  .extend({ groupId: z.uuid(), membersCanManageEvents: z.boolean() });
export const joinSchema = z.object({
  code: z.string().trim().regex(/^[A-Fa-f0-9]{24}$/),
});
