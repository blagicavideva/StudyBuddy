import { z } from "zod";
export const emailSchema = z.string().email("email").max(254, "email");
export const passwordSchema = z
  .string()
  .min(8, "password")
  .max(128, "password")
  .regex(/[a-z]/, "password")
  .regex(/[A-Z]/, "password")
  .regex(/[0-9]/, "password");
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "required").max(128, "password"),
});
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(2, "name").max(80, "name"),
});
export const profileSchema = z
  .object({
    displayName: z.string().trim().min(2, "name").max(80, "name"),
    facultyId: z.uuid().nullable(),
    programId: z.uuid().nullable(),
    studyYear: z.number().int().min(1).max(8).nullable(),
    studyTrack: z.enum(["BU81", "BU82"]).nullable().default(null),
    subjectIds: z.array(z.uuid()).max(50),
    subjectPurposes: z.array(z.object({id:z.uuid(),purpose:z.enum(["studying","repeating","help"])})).max(50).default([]),
    tutorEnabled: z.boolean().default(false),
    tutorBio: z.string().max(1200).default(""),
    tutorExperience: z.string().max(1200).default(""),
    tutorAvailability: z.string().max(500).default(""),
    tutorMeetingMode: z.enum(["in_person","remote","either"]).default("either"),
    tutorOfferIds: z.array(z.uuid()).max(50).default([]),
    meetingMode: z.enum(["in_person", "remote", "either"]),
    studyStyle: z.enum(["quiet", "discussion", "either"]),
  })
  .refine((value) => !value.programId || !!value.facultyId, {
    message: "invalid",
    path: ["programId"],
  })
  .refine((value) => !value.tutorEnabled || (!!value.programId && value.tutorOfferIds.length > 0), {message:"invalid",path:["tutorOfferIds"]})
  .refine((value) => !value.tutorEnabled || value.tutorBio.trim().length >= 10, {message:"invalid",path:["tutorBio"]})
  .refine((value) => !value.tutorEnabled || value.tutorExperience.trim().length >= 3, {message:"invalid",path:["tutorExperience"]})
  .refine((value) => !value.tutorEnabled || value.tutorAvailability.trim().length >= 2, {message:"invalid",path:["tutorAvailability"]})
  .refine((value) => value.subjectPurposes.every((x) => value.subjectIds.includes(x.id)), {message:"invalid",path:["subjectPurposes"]});
