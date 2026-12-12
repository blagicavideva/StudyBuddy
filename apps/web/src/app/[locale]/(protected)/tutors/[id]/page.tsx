import { notFound } from "next/navigation";
import { z } from "zod";
import { getTranslations } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { TutorRequestForm } from "@/features/tutors/forms";
export default async function Page({params}:{params:Promise<{locale:string;id:string}>}){
 const {locale,id}=await params;if(!z.uuid().safeParse(id).success)notFound();const {supabase}=await requireUser(locale),t=await getTranslations("Tutors"),pt=await getTranslations("Profile");
 const {data}=await supabase.rpc("discover_tutors",{});const offers=(data??[]).filter(x=>x.tutor_id===id);if(!offers.length)notFound();const first=offers[0];
 return <div className="mx-auto grid max-w-3xl gap-5"><header className="rounded-2xl border bg-card p-6"><p className="text-sm text-muted-foreground">{locale==="sl"?first.program_name_sl:first.program_name_en}</p><h1 className="mt-2 text-3xl font-bold">{first.display_name}</h1>{first.bio&&<p className="mt-4 whitespace-pre-wrap">{first.bio}</p>}{first.experience&&<p className="mt-3 text-sm"><strong>{t("experience")}:</strong> {first.experience}</p>}{first.availability&&<p className="mt-2 text-sm"><strong>{t("availability")}:</strong> {first.availability}</p>}<p className="mt-2 text-sm">{t("mode")}: {pt(first.meeting_mode)}</p></header><section className="rounded-2xl border bg-card p-6"><h2 className="mb-4 text-xl font-bold">{t("subjects")}</h2><ul className="grid gap-2 sm:grid-cols-2">{offers.map(o=><li key={o.program_subject_id} className="rounded-xl bg-secondary p-3">{locale==="sl"?o.subject_name_sl:o.subject_name_en} · {pt("yearOption",{year:o.study_year})} <span className="text-xs">{o.kind==="elective"?t("elective"):o.kind==="track"?`${t("trackCourse")} (${o.track_code})`:t("required")}</span></li>)}</ul></section><TutorRequestForm tutorId={id} offers={offers.map(o=>({id:o.program_subject_id,name:locale==="sl"?o.subject_name_sl:o.subject_name_en,year:o.study_year,code:null}))}/></div>
}
