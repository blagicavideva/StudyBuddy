import { getTranslations } from "next-intl/server";
import { AuthForm } from "@/features/auth/auth-form";
import { createClient } from "@/lib/supabase/server";
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const t = await getTranslations("Auth");
  const supabase=await createClient();
  const [{data:universities},{data:faculties},{data:programs},{data:offers}]=await Promise.all([
    supabase.from("universities").select("id,name_sl,name_en").order("name_sl"),
    supabase.from("faculties").select("id,name_sl,name_en,university_id").order("name_sl"),
    supabase.from("programs").select("id,name_sl,name_en,faculty_id,code").order("name_sl"),
    supabase.from("program_subjects").select("id,program_id,subject_id,study_year,semester,kind,track_code,subjects(name_sl,name_en,code)").eq("academic_year","2026/2027").order("study_year"),
  ]);
  const catalog={universities:universities??[],faculties:faculties??[],programs:programs??[],offers:(offers??[]).flatMap(x=>x.subjects?[{...x,subject:x.subjects}]:[])};
  return (
    <>
      <h1 className="mb-8 text-3xl font-bold tracking-tight">{t("register")}</h1>
      <AuthForm mode="register" nextPath={next} catalog={catalog} />
    </>
  );
}
