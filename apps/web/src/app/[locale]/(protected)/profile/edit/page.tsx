import { getTranslations } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { ProfileForm } from "@/features/profile/profile-form";
import { profileSchema } from "@/lib/validation/auth";
import { Link } from "@/i18n/navigation";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { user, supabase } = await requireUser(locale);
  const [
    { data: p },
    { data: universities },
    { data: faculties },
    { data: programs },
    { data: programSubjects },
    { data: selected },
    { data: prefs },
    { data: tutor },
    { data: tutorSubjects },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("universities").select("*"),
    supabase.from("faculties").select("*"),
    supabase.from("programs").select("*"),
    supabase.from("program_subjects").select("id,program_id,subject_id,academic_year,study_year,semester,kind,track_code,subjects(id,name_sl,name_en,code)").order("study_year").order("semester"),
    supabase.from("user_subjects").select("subject_id,purpose").eq("user_id", user.id),
    supabase.from("study_preferences").select("*").eq("user_id", user.id).single(),
    supabase.from("tutor_profiles").select("*").eq("user_id",user.id).maybeSingle(),
    supabase.from("tutor_subjects").select("program_subject_id").eq("tutor_id",user.id),
  ]);
  const t = await getTranslations("Profile");
  if (!p) throw new Error("Profile unavailable");
  return (
    <div className="max-w-3xl">
      <Link href="/profile" className="mb-4 inline-block text-sm font-semibold text-primary">‹ {t("backToProfile")}</Link>
      <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
      <p className="mb-8 mt-2 text-muted-foreground">{t("description")}</p>
      <ProfileForm
      universities={universities ?? []}
      faculties={faculties ?? []}
        programs={programs ?? []}
      programSubjects={(programSubjects ?? []).flatMap((x)=>x.subjects? [{...x,subject:x.subjects}]:[])}
        profile={{
          ...profileSchema.parse({
            displayName: p.display_name,
            facultyId: p.faculty_id,
            programId: p.program_id,
            studyYear: p.study_year,
            studyTrack: p.study_track,
            subjectIds: selected?.map((s) => s.subject_id) ?? [],
            subjectPurposes: selected?.map((s) => ({id:s.subject_id,purpose:s.purpose as "studying"|"repeating"|"help"})) ?? [],
            tutorEnabled: tutor?.is_active ?? false,
            tutorBio: tutor?.bio ?? "",
            tutorExperience: tutor?.experience ?? "",
            tutorAvailability: tutor?.availability ?? "",
            tutorMeetingMode: (tutor?.meeting_mode ?? "either") as "in_person"|"remote"|"either",
            tutorOfferIds: tutorSubjects?.map((s)=>s.program_subject_id) ?? [],
            meetingMode: prefs?.meeting_mode ?? "either",
            studyStyle: prefs?.study_style ?? "either",
          }),
          hasAvatar: !!p.avatar_path,
        }}
      />
    </div>
  );
}
