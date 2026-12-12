"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { emailSchema, loginSchema, passwordSchema, registerSchema } from "@/lib/validation/auth";
import { z } from "zod";
import { routing } from "@/i18n/routing";
import { safeNext } from "@/lib/safe-next";

export type AuthResult = { error?: string; success?: string };
export async function loginFormAction(locale:string,nextPath:string|undefined,_state:AuthResult,formData:FormData):Promise<AuthResult>{
  return login({email:formData.get("email"),password:formData.get("password")},locale,nextPath);
}
export async function registerFormAction(locale:string,nextPath:string|undefined,_state:AuthResult,formData:FormData):Promise<AuthResult>{
  return register({email:formData.get("email"),password:formData.get("password"),displayName:formData.get("displayName"),universityId:formData.get("universityId"),facultyId:formData.get("facultyId"),programId:formData.get("programId"),studyYear:formData.get("studyYear"),studyTrack:formData.get("studyTrack"),subjectIds:formData.getAll("subjectIds")},locale,nextPath);
}
export async function resetPasswordFormAction(locale:string,_state:AuthResult,formData:FormData):Promise<AuthResult>{
  return resetPassword({email:formData.get("email")},locale);
}
export async function updatePasswordFormAction(_state:AuthResult,formData:FormData):Promise<AuthResult>{
  return updatePassword({password:formData.get("password")});
}
function safeLocale(locale: string) {
  return routing.locales.includes(locale as "sl" | "en") ? locale : "sl";
}
async function siteOrigin() {
  // Only a configured origin is used in email links, never an untrusted Host header.
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100";
}
export async function login(data: unknown, locale: string, nextPath?: string): Promise<AuthResult> {
  const parsed = loginSchema.safeParse(data);
  if (!parsed.success) return { error: "failed" };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "invalidCredentials" };
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return { error: "failed" };
  const { data: profile } = await supabase
    .from("profiles")
    .select("locale")
    .eq("id", user.user!.id)
    .single();
  const preferred = safeLocale(profile?.locale ?? locale);
  (await cookies()).set("NEXT_LOCALE", preferred, { path: "/", sameSite: "lax", maxAge: 31536000 });
  redirect(`/${preferred}${safeNext(nextPath)}`);
}
export async function register(
  data: unknown,
  locale: string,
  nextPath?: string,
): Promise<AuthResult> {
  const parsed = registerSchema.extend({
    universityId:z.union([z.literal(""),z.uuid()]),
    facultyId:z.union([z.literal(""),z.uuid()]).optional(),
    programId:z.union([z.literal(""),z.uuid()]).optional(),
    studyYear:z.union([z.literal(""),z.coerce.number().int().min(1).max(8)]).optional(),
    studyTrack:z.enum(["","BU81","BU82"]).optional(),
    subjectIds:z.array(z.uuid()).max(50).default([]),
  }).safeParse(data);
  if (!parsed.success) return { error: "failed" };
  const supabase = await createClient();
  const { email, password, displayName, universityId, facultyId, programId, studyYear, studyTrack, subjectIds } = parsed.data;
  const fId=facultyId||null,pId=programId||null;
  if(!universityId||!fId||!pId)return {error:"failed"};
  {
    const [{data:program},{data:faculty}] = await Promise.all([supabase.from("programs").select("id,faculty_id,code").eq("id",pId).maybeSingle(),supabase.from("faculties").select("id,university_id").eq("id",fId??"").maybeSingle()]);
    if(!program||!faculty||program.faculty_id!==fId||faculty.university_id!==universityId)return {error:"failed"};
    if(studyTrack&&program.code!=="BU80")return {error:"failed"};
    if(subjectIds.length){const {data:offers}=await supabase.from("program_subjects").select("subject_id").eq("program_id",pId).eq("academic_year","2026/2027").in("subject_id",subjectIds);if(new Set(offers?.map(x=>x.subject_id)).size!==new Set(subjectIds).size)return {error:"failed"};}
  }
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName, locale: safeLocale(locale), faculty_id:fId,program_id:pId,study_year:studyYear===""?null:studyYear,study_track:studyTrack||null,subject_ids:subjectIds },
      emailRedirectTo: `${await siteOrigin()}/auth/callback?locale=${safeLocale(locale)}&next=${encodeURIComponent(safeNext(nextPath))}`,
    },
  });
  return error ? { error: "failed" } : { success: "checkEmail" };
}
export async function resetPassword(data: unknown, locale: string): Promise<AuthResult> {
  const parsed = emailSchema.safeParse((data as { email?: unknown })?.email);
  if (!parsed.success) return { error: "failed" };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${await siteOrigin()}/auth/callback?locale=${safeLocale(locale)}&recovery=1`,
  });
  return { success: "resetSent" };
}
export async function updatePassword(data: unknown): Promise<AuthResult> {
  const parsed = passwordSchema.safeParse((data as { password?: unknown })?.password);
  if (!parsed.success) return { error: "failed" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "invalidLink" };
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  return error ? { error: "failed" } : { success: "passwordUpdated" };
}
export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const locale = safeLocale((await cookies()).get("NEXT_LOCALE")?.value ?? "sl");
  redirect(`/${locale}/login`);
}
