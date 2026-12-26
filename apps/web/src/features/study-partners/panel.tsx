"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { inputInstant, localInput } from "@/features/calendar/dates";
import type { Database } from "@/lib/supabase/database.types";
import { partnerAction } from "./actions";
import { FormDialog, useCloseFormDialog } from "@/components/form-dialog";

type Tables = Database["public"]["Tables"];
type Functions = Database["public"]["Functions"];
type RequestRow = Tables["study_requests"]["Row"];
type Match = Functions["discover_study_partners"]["Returns"][number];
type Invitation = Functions["my_study_invitations"]["Returns"][number];
type Subject = { id: string; name_sl: string; name_en: string };
type Run = (input: unknown) => Promise<{ success?: boolean; error?: string; id?: string; groupId?: string }>;
const primary = "rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50";
const outline = "rounded-xl border px-3 py-2 text-sm font-semibold disabled:opacity-50";

export function PartnerPanel({ requests, subjects, invitations, matches, sourceId, zone, locale, now }: {
  requests: RequestRow[]; subjects: Subject[]; invitations: Invitation[]; matches: Match[];
  sourceId: string; zone: string; locale: string; now: number;
}) {
  const t = useTranslations("Partners"), router = useRouter();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const dialogError = error ? t(error === "duplicate" ? "duplicate" : error === "forbidden" ? "forbidden" : "invalid") : undefined;
  const run: Run = async input => {
    setBusy(true); setError("");
    try {
      const result = await partnerAction(input);
      if (result.error) setError(result.error);
      else router.refresh();
      return result;
    } catch { setError("invalid"); return { error: "invalid" }; }
    finally { setBusy(false); }
  };
  const name = (s: Subject) => locale === "sl" ? s.name_sl : s.name_en;
  const time = (s: string) => new Intl.DateTimeFormat(locale, { timeZone: zone, dateStyle: "medium", timeStyle: "short" }).format(new Date(s));
  const range = (s: string, e: string) => `${time(s)} – ${time(e)}`;
  return <div className="grid gap-6">
    {error && <p role="alert" className="rounded-xl border border-destructive p-3 text-destructive">
      {t(error === "duplicate" ? "duplicate" : error === "forbidden" ? "forbidden" : "invalid")}</p>}
    <section className="grid gap-4 rounded-2xl border bg-card p-5">
      <h2 className="text-xl font-bold">{t("myRequests")}</h2>
      {!subjects.length ? <p>{t("chooseSubjects")} <Link href="/profile/edit" className="text-primary underline">{t("profile")}</Link></p> :
        <div><FormDialog title={t("newRequest")} error={dialogError}>
          <RequestForm subjects={subjects} zone={zone} locale={locale} busy={busy} run={run}
            onSaved={id => router.push(`/partners?request=${id}`)} />
        </FormDialog></div>}
      {!requests.length && <p className="text-sm text-muted-foreground">{t("noRequests")}</p>}
      {requests.map(r => {
        const active = r.status === "open" && Date.parse(r.starts_at) > now;
        const subject = subjects.find(s => s.id === r.subject_id);
        return <article key={r.id} className={`grid gap-2 rounded-xl border p-4 ${sourceId === r.id ? "border-primary" : ""}`}>
          <h3 className="font-bold">{r.topic}</h3>
          <p className="text-sm text-muted-foreground">{subject ? name(subject) : ""} · {range(r.starts_at, r.ends_at)}</p>
          <p className="text-xs">{t(active ? "open" : r.status === "closed" ? "closed" : "expired")} · {t(r.meeting_mode as "either")} · {t(r.study_style as "either")}</p>
          {active && <div className="flex flex-wrap gap-2">
            <Link href={`/partners?request=${r.id}`} className={outline}>{t("showMatches")}</Link>
            <button className={outline} disabled={busy} onClick={() => {
              if (window.confirm(t("confirmClose"))) void run({ action: "close", id: r.id });
            }}>{t("close")}</button>
          </div>}
          {r.status === "open" && <div><FormDialog title={t("edit")} error={dialogError}>
            <RequestForm initial={r} subjects={subjects} zone={zone} locale={locale} busy={busy} run={run}
              onSaved={id => router.push(`/partners?request=${id}`)} />
          </FormDialog></div>}
        </article>;
      })}
    </section>
    <section className="grid gap-4 rounded-2xl border bg-card p-5">
      <h2 className="text-xl font-bold">{t("matches")}</h2>
      <p className="text-sm text-muted-foreground">{t("scoreHelp")}</p>
      {!sourceId ? <p>{t("publishFirst")}</p> : !matches.length ? <p>{t("noMatches")}</p> : matches.map(m =>
        <article key={m.request_id} className="grid gap-2 rounded-xl border p-4">
          <div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">{m.display_name}</h3>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold">{t("score", { score: m.score })}</span></div>
          <p>{m.topic}</p><p className="text-sm text-muted-foreground">{range(m.starts_at, m.ends_at)}</p>
          <p className="text-xs text-muted-foreground">{t(m.meeting_mode as "either")} · {t(m.study_style as "either")}</p>
          {m.invitation_status ? <p className="text-sm">{t("status")}: {t(m.invitation_status as "pending")}</p> :
            <button className={primary + " justify-self-start"} disabled={busy} onClick={() => void run({ action: "send", source: sourceId, target: m.request_id })}>{t("invite")}</button>}
        </article>)}
    </section>
    <section className="grid gap-4 rounded-2xl border bg-card p-5">
      <h2 className="text-xl font-bold">{t("invitations")}</h2>
      {!invitations.length && <p>{t("noInvitations")}</p>}
      {invitations.map(i => <article key={i.id} className="grid gap-2 rounded-xl border p-4">
        <h3 className="font-bold">{i.other_name} · {locale === "sl" ? i.subject_sl : i.subject_en}</h3>
        <p>{i.topic}</p><p className="text-sm text-muted-foreground">{range(i.starts_at, i.ends_at)}</p>
        <p className="text-sm">{t(i.direction as "incoming")} · {t(i.status as "pending")}</p>
        {i.direction === "incoming" && i.status === "pending" && <div className="flex gap-2">
          <button className={primary} disabled={busy} onClick={() => void run({ action: "respond", id: i.id, accept: true })}>{t("accept")}</button>
          <button className={outline} disabled={busy} onClick={() => void run({ action: "respond", id: i.id, accept: false })}>{t("reject")}</button>
        </div>}
        {i.group_id && <Link href={`/groups/${i.group_id}`} className="text-primary font-semibold">{t("openGroup")}</Link>}
      </article>)}
    </section>
    <p className="text-xs text-muted-foreground">{t("zone", { zone })}</p>
  </div>;
}

function RequestForm({ initial, subjects, zone, locale, busy, run, onSaved }: {
  initial?: RequestRow; subjects: Subject[]; zone: string; locale: string; busy: boolean; run: Run; onSaved: (id: string) => void;
}) {
  const t = useTranslations("Partners");
  const close = useCloseFormDialog();
  const [dateError, setDateError] = useState(false);
  return <form className="grid gap-3" onSubmit={async e => {
    e.preventDefault(); const form = e.currentTarget, fd = new FormData(form);
    const start = inputInstant(String(fd.get("start")), zone), end = inputInstant(String(fd.get("end")), zone);
    if (!start || !end || end <= start || Date.parse(end) - Date.parse(start) > 43200000) { setDateError(true); return; }
    setDateError(false);
    const result = await run({ action: "save", id: initial?.id ?? null, subject: fd.get("subject"), topic: fd.get("topic"),
      start, end, meeting: fd.get("meeting"), style: fd.get("style") });
    if (result.success && result.id) {
      if (!initial) form.reset();
      close(); onSaved(result.id);
    }
  }}>
    <label className="field">{t("subject")}<select aria-label={t("subject")} className="select" name="subject" defaultValue={initial?.subject_id} required>
      {subjects.map(s => <option key={s.id} value={s.id}>{locale === "sl" ? s.name_sl : s.name_en}</option>)}</select></label>
    <label className="field">{t("topic")}<input className="select" name="topic" required minLength={3} maxLength={160} defaultValue={initial?.topic} /></label>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="field">{t("start")}<input className="select" type="datetime-local" name="start" required defaultValue={initial ? localInput(initial.starts_at, zone) : ""} /></label>
      <label className="field">{t("end")}<input className="select" type="datetime-local" name="end" required defaultValue={initial ? localInput(initial.ends_at, zone) : ""} /></label>
      <label className="field">{t("meeting")}<select aria-label={t("meeting")} className="select" name="meeting" defaultValue={initial?.meeting_mode ?? "either"}>
        {["either","in_person","remote"].map(v => <option key={v} value={v}>{t(v as "either")}</option>)}</select></label>
      <label className="field">{t("style")}<select aria-label={t("style")} className="select" name="style" defaultValue={initial?.study_style ?? "either"}>
        {["either","quiet","discussion"].map(v => <option key={v} value={v}>{t(v as "either")}</option>)}</select></label>
    </div>
    {dateError && <p role="alert" className="text-destructive">{t("dateError")}</p>}
    <button className={primary + " justify-self-start"} disabled={busy}>{t(initial ? "save" : "publish")}</button>
  </form>;
}
