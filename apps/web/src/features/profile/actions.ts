"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/validation/auth";
export async function saveProfile(input: unknown) {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "invalid" };
  const p = parsed.data;
  const { error } = await supabase.rpc("update_student_profile_v2", {
    p_display_name: p.displayName,
    p_faculty_id: p.facultyId ?? undefined,
    p_program_id: p.programId ?? undefined,
    p_study_year: p.studyYear ?? undefined,
    p_study_track: p.studyTrack ?? undefined,
    p_subjects: p.subjectIds.map((id) => ({id,purpose:p.subjectPurposes.find((x)=>x.id===id)?.purpose??"studying"})),
    p_meeting_mode: p.meetingMode,
    p_study_style: p.studyStyle,
  });
  if (error) return { error: "invalid" };
  const { error: tutorError } = p.programId ? await supabase.rpc("save_tutor_profile", {
    p_program_id: p.programId,
    p_is_active: p.tutorEnabled,
    p_bio: p.tutorBio,
    p_experience: p.tutorExperience,
    p_availability: p.tutorAvailability,
    p_meeting_mode: p.tutorMeetingMode,
    p_offer_ids: p.tutorOfferIds,
  }) : await supabase.rpc("deactivate_tutor_profile");
  if (tutorError) return { error: "invalid" };
  revalidatePath("/", "layout");
  return { success: true };
}
export async function saveLocale(input: unknown) {
  const parsed = z.enum(["sl", "en"]).safeParse(input);
  if (!parsed.success) return { error: true };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: true };
  const { error } = await supabase
    .from("profiles")
    .update({ locale: parsed.data })
    .eq("id", user.id);
  if (error) return { error: true };
  (await cookies()).set("NEXT_LOCALE", parsed.data, {
    path: "/",
    sameSite: "lax",
    maxAge: 31536000,
  });
  return { success: true };
}

export async function submitCatalogSuggestion(_state:{error?:string;success?:boolean},formData:FormData):Promise<{error?:string;success?:boolean}>{
  const parsed=z.object({kind:z.enum(["university","faculty","program","subject"]),name:z.string().trim().min(3).max(160),details:z.string().max(1000),facultyId:z.union([z.literal(""),z.uuid()]),programId:z.union([z.literal(""),z.uuid()])}).safeParse(Object.fromEntries(formData));
  if(!parsed.success)return {error:"invalid"};const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return {error:"failed"};
  const {error}=await supabase.from("catalog_suggestions").insert({user_id:user.id,kind:parsed.data.kind,name:parsed.data.name,details:parsed.data.details,faculty_id:parsed.data.facultyId||null,program_id:parsed.data.programId||null});
  return error?{error:"failed"}:{success:true};
}
