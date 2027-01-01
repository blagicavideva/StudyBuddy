"use client";
import { ClientForm, useHydrated } from "@/components/client-form";
import { useState } from "react";
import { useActionState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Image from "next/image";
import { ImagePlus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { profileSchema } from "@/lib/validation/auth";
import { saveProfile, submitCatalogSuggestion } from "./actions";
import { prepareAvatar } from "@/lib/prepare-avatar";
export type CatalogItem = { id: string; name_sl: string; name_en: string; faculty_id?: string; university_id?:string; code?:string|null };
export type ProgramSubject = {id:string;program_id:string;subject_id:string;academic_year:string;study_year:number;semester:string;kind:string;track_code:string|null;subject:{id:string;name_sl:string;name_en:string;code:string|null}};
type ProfileData = z.infer<typeof profileSchema> & { hasAvatar: boolean };

export function ProfileForm({
  profile,
  universities,
  faculties,
  programs,
  programSubjects,
}: {
  profile: ProfileData;
  universities:CatalogItem[];
  faculties: CatalogItem[];
  programs: CatalogItem[];
  programSubjects: ProgramSubject[];
}) {
  const t = useTranslations("Profile"),
    c = useTranslations("Common"),
    v = useTranslations("Validation");
  const locale = useLocale();
  const router = useRouter();
  const hydrated = useHydrated();
  const [suggestion,suggestAction,suggestPending]=useActionState(submitCatalogSuggestion,{} as {error?:string;success?:boolean});
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [avatarVersion, setAvatarVersion] = useState(0);
  const [universityId, setUniversityId] = useState(() => faculties.find(x => x.id === profile.facultyId)?.university_id ?? "");
  const form = useForm({ resolver: zodResolver(profileSchema), defaultValues: profile });
  const faculty = useWatch({ control: form.control, name: "facultyId" });
  const selected = useWatch({ control: form.control, name: "subjectIds" });
  const program = useWatch({ control: form.control, name: "programId" });
  const year = useWatch({ control: form.control, name: "studyYear" });
  const track = useWatch({ control: form.control, name: "studyTrack" });
  const purposes = useWatch({ control: form.control, name: "subjectPurposes" }) ?? [];
  const tutorEnabled = useWatch({ control: form.control, name: "tutorEnabled" });
  const tutorOfferIds = useWatch({ control: form.control, name: "tutorOfferIds" }) ?? [];
  const name = (item: CatalogItem) => (locale === "sl" ? item.name_sl : item.name_en);
  const offered=programSubjects.filter((x)=>x.program_id===program);
  const uniqueSubjects=[...new Map(offered.map(x=>[x.subject_id,x])).values()].filter((x)=>name(x.subject).toLocaleLowerCase(locale).includes(query.toLocaleLowerCase(locale)));
  const submit = form.handleSubmit(async (data) => {
    setError("");
    setStatus("");
    const result = await saveProfile(data);
    if (result.error) setError(v(result.error));
    else {
      setStatus(t("saved"));
      router.refresh();
    }
  });
  return (
    <div className="grid gap-8">
      <section className="flex flex-wrap items-center gap-5 rounded-2xl border bg-card p-6">
        {(profile.hasAvatar || avatarVersion > 0) && (
          <Image
            unoptimized
            src={`/api/avatar?v=${avatarVersion}`}
            width={72}
            height={72}
            alt={t("avatar")}
            className="size-18 rounded-2xl object-cover"
          />
        )}
        <div className="grid gap-2">
          <label htmlFor="avatar" className={`inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 py-2 font-semibold text-white focus-within:ring-2 ${!hydrated || uploading ? "opacity-50" : ""}`}>
            <ImagePlus className="size-4" aria-hidden />{t("uploadAvatar")}
          <Input
            id="avatar"
            type="file"
            className="sr-only"
            accept="image/png,image/jpeg,image/webp"
            disabled={!hydrated || uploading}
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setUploading(true);
              setError("");
              setStatus("");
              try {
                const body = new FormData();
                body.set("file", await prepareAvatar(file));
                const response = await fetch("/api/avatar", { method: "POST", body });
                const result = await response.json();
                if (!response.ok) setError(v(result.error));
                else {
                  setAvatarVersion((x) => x + 1);
                  setStatus(t("avatarSaved"));
                  router.refresh();
                }
              } catch (error) {
                setError(error instanceof Error && ["fileSize", "fileType"].includes(error.message) ? v(error.message) : c("error"));
              } finally {
                setUploading(false);
              }
            }}
          />
          </label>
          <p className="text-xs text-muted-foreground">
            {uploading ? c("loading") : t("avatarHint")}
          </p>
        </div>
      </section>
      <ClientForm
        onSubmit={submit}
        className="grid gap-6 rounded-2xl border bg-card p-6"
        noValidate
      >
        <div className="field">
          <Label htmlFor="profile-name">{t("name")}</Label>
          <Input
            id="profile-name"
            {...form.register("displayName")}
            aria-invalid={!!form.formState.errors.displayName}
            aria-describedby="profile-name-error"
          />
          <p id="profile-name-error" className="text-sm text-destructive">
            {form.formState.errors.displayName && v("name")}
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="field">
            <Label htmlFor="university">{t("university")}</Label>
            <select id="university" className="select" value={universityId} onChange={e=>{setUniversityId(e.target.value);form.setValue("facultyId",null);form.setValue("programId",null);form.setValue("subjectIds",[]);form.setValue("subjectPurposes",[]);form.setValue("tutorOfferIds",[]);}}>
              <option value="">{c("select")}</option>
              {universities.map(x=><option key={x.id} value={x.id}>{name(x)}</option>)}
            </select>
          </div>
          <div className="field">
            <Label htmlFor="faculty">{t("faculty")}</Label>
            <select
              id="faculty"
              className="select"
              value={faculty ?? ""}
              onChange={(e) => {
                form.setValue("facultyId", e.target.value || null);
                form.setValue("programId", null);
                form.setValue("subjectIds",[]);form.setValue("subjectPurposes",[]);form.setValue("tutorOfferIds",[]);
              }}
              disabled={!universityId}
            >
              <option value="">{c("select")}</option>
              {faculties.filter(x=>x.university_id===universityId).map((x) => (
                <option key={x.id} value={x.id}>
                  {name(x)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <Label htmlFor="program">{t("program")}</Label>
            <select
              id="program"
              className="select"
              value={program ?? ""}
              onChange={(e) => {form.setValue("programId", e.target.value || null);form.setValue("subjectIds",[]);form.setValue("subjectPurposes",[]);form.setValue("tutorOfferIds",[]);}}
              disabled={!faculty}
            >
              <option value="">{c("select")}</option>
              {programs
                .filter((x) => x.faculty_id === faculty)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {name(x)}
                  </option>
                ))}
            </select>
          </div>
        </div>
        <div className="field">
          <Label htmlFor="track">{t("track")}</Label>
          <select id="track" className="select" value={track??""} onChange={e=>form.setValue("studyTrack",(e.target.value||null) as "BU81"|"BU82"|null)}>
            <option value="">{t("allTracks")}</option><option value="BU81">{t("informationSystems")}</option><option value="BU82">{t("informationSecurity")}</option>
          </select>
        </div>
        <div className="field">
          <Label htmlFor="year">{t("year")}</Label>
          <select
            id="year"
            className="select"
            value={year ?? ""}
            onChange={(e) =>
              form.setValue("studyYear", e.target.value ? Number(e.target.value) : null)
            }
          >
            <option value="">{c("select")}</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((x) => (
              <option key={x} value={x}>
                {t("yearOption", { year: x })}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="grid gap-3">
          <legend className="mb-1 text-sm font-medium">{t("subjects")}</legend>
          <p className="text-xs text-muted-foreground">{t("subjectsAllYears")}</p>
          <Input
            aria-label={t("subjectSearch")}
            placeholder={t("subjectSearch")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="grid max-h-[34rem] gap-4 overflow-auto">
            {[1,2,3].map(y=><details key={y} open={query.trim().length>0} className="rounded-xl border p-3"><summary className="cursor-pointer font-semibold">{t("yearOption",{year:y})}</summary><div className="mt-3 grid gap-2">{uniqueSubjects.filter(x=>x.study_year===y).map(x=>{
              const sid=x.subject_id,isSelected=selected.includes(sid),course=offered.filter(o=>o.subject_id===sid);
              const purpose=purposes.find(p=>p.id===sid)?.purpose??"studying";
              return <div key={sid} className="rounded-xl border p-3"><div className="flex items-start gap-3"><input aria-label={name(x.subject)} className="mt-1 size-4 accent-primary" type="checkbox" checked={isSelected} onChange={e=>{
                const ids=e.target.checked?[...selected,sid]:selected.filter(id=>id!==sid);
                const nextPurposes=e.target.checked?[...purposes,{id:sid,purpose:"studying" as const}]:purposes.filter(p=>p.id!==sid);
                form.setValue("subjectIds",ids);form.setValue("subjectPurposes",nextPurposes);
              }}/><div className="min-w-0 flex-1"><p className="text-sm font-medium">{name(x.subject)}</p><p className="mt-1 text-xs text-muted-foreground">{x.subject.code??""} · {course.map(o=>o.semester==="winter"?t("winterSemester"):t("summerSemester")).filter((z,i,a)=>a.indexOf(z)===i).join(", ")} · {course.some(o=>o.kind==="elective")?t("elective"):course.some(o=>o.kind==="track")?t("trackSpecific"):t("required")}</p></div></div>{isSelected&&<select aria-label={`${name(x.subject)} – ${t("subjectPurpose")}`} className="select mt-3" value={purpose} onChange={e=>form.setValue("subjectPurposes",[...purposes.filter(p=>p.id!==sid),{id:sid,purpose:e.target.value as "studying"|"repeating"|"help"}])}>{["studying","repeating","help"].map(key=><option key={key} value={key}>{t(key)}</option>)}</select>}</div>;
            })}</div></details>)}
            {!uniqueSubjects.length&&<p className="text-sm text-muted-foreground">{program?t("noProgramSubjects"):t("chooseProgramFirst")}</p>}
          </div>
        </fieldset>
        <fieldset className="grid gap-4 rounded-2xl border p-4">
          <legend className="px-2 text-sm font-semibold">{t("tutorTitle")}</legend>
          <label className="flex items-center gap-3"><input type="checkbox" className="size-4 accent-primary" checked={tutorEnabled} onChange={e=>form.setValue("tutorEnabled",e.target.checked)}/><span className="font-medium">{t("becomeTutor")}</span></label>
          {tutorEnabled&&<><p className="text-sm text-muted-foreground">{t("tutorIntro")}</p><div className="field"><Label htmlFor="tutor-bio">{t("tutorBio")}</Label><textarea id="tutor-bio" className="select min-h-20" minLength={10} required maxLength={1200} {...form.register("tutorBio")}/>{form.formState.errors.tutorBio&&<p className="text-sm text-destructive">{t("tutorBioRequired")}</p>}</div><div className="field"><Label htmlFor="tutor-experience">{t("tutorExperience")}</Label><textarea id="tutor-experience" className="select min-h-20" minLength={3} required maxLength={1200} {...form.register("tutorExperience")}/>{form.formState.errors.tutorExperience&&<p className="text-sm text-destructive">{t("tutorExperienceRequired")}</p>}</div><div className="field"><Label htmlFor="tutor-availability">{t("tutorAvailability")}</Label><Input id="tutor-availability" minLength={2} required maxLength={500} {...form.register("tutorAvailability")}/>{form.formState.errors.tutorAvailability&&<p className="text-sm text-destructive">{t("tutorAvailabilityRequired")}</p>}</div><div className="field"><Label htmlFor="tutor-meeting">{t("tutorMeetingMode")}</Label><select id="tutor-meeting" className="select" {...form.register("tutorMeetingMode")}>{["either","in_person","remote"].map(x=><option key={x} value={x}>{t(x)}</option>)}</select></div><div className="grid gap-2"><p className="text-sm font-medium">{t("tutorSubjects")}</p>{[1,2,3].map(y=><details key={y} className="rounded-xl border p-3"><summary className="cursor-pointer font-semibold">{t("yearOption",{year:y})}</summary><div className="mt-3 grid gap-2">{offered.filter(o=>o.study_year===y).map(o=><label key={o.id} className="flex items-center gap-3 rounded-xl border p-3 text-sm"><input className="size-4 accent-primary" type="checkbox" checked={tutorOfferIds.includes(o.id)} onChange={e=>form.setValue("tutorOfferIds",e.target.checked?[...tutorOfferIds,o.id]:tutorOfferIds.filter(id=>id!==o.id))}/><span>{name(o.subject)} <span className="text-xs text-muted-foreground">{o.subject.code} · {o.kind==="elective"?t("elective"):o.kind==="track"?`${t("trackSpecific")} (${o.track_code})`:t("required")}</span></span></label>)}</div></details>)}</div>{form.formState.errors.tutorOfferIds&&<p className="text-sm text-destructive">{t("tutorSubjectRequired")}</p>}</>}
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="field">
            <Label htmlFor="meeting">{t("meetingMode")}</Label>
            <select id="meeting" className="select" {...form.register("meetingMode")}>
              {["either", "in_person", "remote"].map((x) => (
                <option key={x} value={x}>
                  {t(x)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <Label htmlFor="style">{t("studyStyle")}</Label>
            <select id="style" className="select" {...form.register("studyStyle")}>
              {["either", "quiet", "discussion"].map((x) => (
                <option key={x} value={x}>
                  {t(x)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <Button disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? c("saving") : c("save")}
        </Button>
      </ClientForm>
      {status && (
        <p role="status" className="rounded-xl bg-primary/10 p-4">
          {status}
        </p>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <section className="rounded-2xl border bg-card p-6"><h2 className="text-lg font-bold">{c("suggestCatalog")}</h2><p className="mt-1 text-sm text-muted-foreground">{c("suggestCatalogHelp")}</p><form action={suggestAction} className="mt-4 grid gap-3 sm:grid-cols-2"><label className="field text-sm">{c("kind")}<select className="select" name="kind" required>{["university","faculty","program","subject"].map(k=><option key={k} value={k}>{c(k as "university"|"faculty"|"program"|"subject")}</option>)}</select></label><label className="field text-sm">{c("name")}<Input name="name" minLength={3} maxLength={160} required/></label><label className="field text-sm sm:col-span-2">{c("details")}<textarea className="select min-h-20" name="details" maxLength={1000}/></label>{suggestion.error&&<p role="alert" className="text-sm text-destructive sm:col-span-2">{c("error")}</p>}{suggestion.success&&<p role="status" className="text-sm text-primary sm:col-span-2">{c("suggestionSent")}</p>}<Button disabled={suggestPending} className="sm:col-span-2">{suggestPending?c("saving"):c("sendSuggestion")}</Button></form></section>
    </div>
  );
}
