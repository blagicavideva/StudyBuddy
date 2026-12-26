"use client";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";
import { inputInstant, validZone } from "@/features/calendar/dates";
import { discussionAction } from "./actions";
import type { discussionData } from "./data";
import { FormDialog, useCloseFormDialog } from "@/components/form-dialog";

type Data = Awaited<ReturnType<typeof discussionData>>;
type Action = Parameters<typeof discussionAction>[1];
type Run = (action: Action, input: unknown) => Promise<boolean>;
const field = "select";
const button = "rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50";
const secondary = "rounded-xl border px-3 py-2 text-sm font-semibold disabled:opacity-50";

export function Discussion({ groupId, userId, data, now, admin, tab }: {
  groupId: string; userId: string; data: Data; now: number; admin: boolean; tab: "polls" | "questions";
}) {
  const t = useTranslations("Discussion"), router = useRouter(), locale = useLocale();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [clock, setClock] = useState(now);
  useEffect(() => {
    const client = createClient();
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const channel = client.channel(`discussion-${groupId}`, {
      config: { postgres_changes_options: { wait: true, timeout: 20000 } },
    }).on("postgres_changes",
      { event: "*", schema: "public", table: "polls", filter: `group_id=eq.${groupId}` },
      () => { clearTimeout(timeout); timeout = setTimeout(() => router.refresh(), 250); })
      .subscribe(status => { if (status === "SUBSCRIBED") router.refresh(); });
    const timer = setInterval(() => { setClock(Date.now()); if (document.visibilityState === "visible") router.refresh(); }, 30000);
    return () => { clearInterval(timer); clearTimeout(timeout); void client.removeChannel(channel); };
  }, [groupId, router]);
  const run: Run = async (action, input) => {
    setBusy(true); setError("");
    try {
      const result = await discussionAction(groupId, action, input);
      if (result.error) { setError(result.error); return false; }
      router.refresh(); return true;
    } catch { setError("failed"); return false; }
    finally { setBusy(false); }
  };
  const zone = validZone(data.zone);
  const format = (s: string) => new Intl.DateTimeFormat(locale, { timeZone: zone, dateStyle: "medium", timeStyle: "short" }).format(new Date(s));
  const name = (id: string) => id === userId ? t("you") : data.members.find(m => m.user_id === id)?.display_name ?? t("member");
  return <div className="grid gap-5">
    <nav className="flex gap-2">
      {(["polls", "questions"] as const).map(value => <Link key={value} href={`/groups/${groupId}/discussion?tab=${value}`}
        className={tab === value ? button : secondary} aria-current={tab === value ? "page" : undefined}>{t(value)}</Link>)}
    </nav>
    {error && <p role="alert" className="rounded-xl border border-destructive p-3 text-destructive">{t(error === "forbidden" ? "forbidden" : error === "closed" ? "closed" : "failed")}</p>}
    {tab === "polls" ? <>
      <PollCreate run={run} busy={busy} zone={zone} error={error} />
      {!data.polls.length && <p className="text-muted-foreground">{t("noPolls")}</p>}
      {data.polls.map(p => <PollCard key={p.id + ":" + data.votes.filter(v => v.poll_id === p.id && v.user_id === userId).map(v => v.option_id).sort().join(",")}
        poll={p} data={data} userId={userId} canManage={admin || !!data.group?.members_can_manage_events}
        closed={clock >= Date.parse(p.closes_at)} run={run} busy={busy} format={format} author={name(p.author_id)} />)}
    </> : <Questions data={data} userId={userId} admin={admin} run={run} busy={busy} error={error} name={name} format={format} />}
  </div>;
}

function PollCreate({ run, busy, zone, error }: { run: Run; busy: boolean; zone: string; error: string }) {
  const t = useTranslations("Discussion");
  return <div><FormDialog title={t("newPoll")} primary error={error ? t("failed") : undefined}><PollCreateFields run={run} busy={busy} zone={zone} /></FormDialog></div>;
}
function PollCreateFields({ run, busy, zone }: { run: Run; busy: boolean; zone: string }) {
  const t = useTranslations("Discussion");
  const close = useCloseFormDialog();
  const [kind, setKind] = useState<"text" | "schedule">("text"), [count, setCount] = useState(2);
  const [invalid, setInvalid] = useState(false);
  return <form className="grid gap-3" onSubmit={async e => {
      e.preventDefault();
      const form = e.currentTarget, fd = new FormData(form);
      const closes = inputInstant(String(fd.get("closes")), zone);
      const options = Array.from({ length: count }, (_, i) => ({
        label: String(fd.get(`label-${i}`) || fd.get(`start-${i}`) || ""),
        ...(kind === "schedule" ? { start: inputInstant(String(fd.get(`start-${i}`)), zone) ?? "",
          end: inputInstant(String(fd.get(`end-${i}`)), zone) ?? "", location: String(fd.get(`location-${i}`) ?? "") } : {}),
      }));
      if (!closes || options.some(o => kind === "schedule" && (!o.start || !o.end || o.end <= o.start))) { setInvalid(true); return; }
      setInvalid(false);
      if (await run("poll_create", { question: fd.get("question"), kind, multiple: fd.get("multiple") === "on", closes_at: closes, options })) {
        form.reset(); setCount(2); setKind("text"); close();
      }
    }}>
      <label className="field">{t("question")}<input name="question" className={field} minLength={3} maxLength={200} required /></label>
      <label className="field">{t("kind")}<select className={field} value={kind} onChange={e => setKind(e.target.value as typeof kind)}>
        <option value="text">{t("textPoll")}</option><option value="schedule">{t("schedulePoll")}</option>
      </select></label>
      <label className="flex items-center gap-2"><input type="checkbox" name="multiple" />{t("multiple")}</label>
      <label className="field">{t("deadline")}<input className={field} type="datetime-local" name="closes" required /></label>
      {Array.from({ length: count }, (_, i) => <fieldset key={i} className="grid gap-2 rounded-xl border p-3">
        <legend className="px-1 text-sm font-semibold">{t("option")} {i + 1}</legend>
        <input className={field} name={`label-${i}`} aria-label={`${t("option")} ${i + 1}`} placeholder={t("option")} required={kind === "text"} maxLength={160} />
        {kind === "schedule" && <>
          <label className="field">{t("start")}<input className={field} type="datetime-local" name={`start-${i}`} required /></label>
          <label className="field">{t("end")}<input className={field} type="datetime-local" name={`end-${i}`} required /></label>
          <input className={field} name={`location-${i}`} placeholder={t("location")} aria-label={t("location")} maxLength={200} />
        </>}
      </fieldset>)}
      <div className="flex gap-2">
        {count < 10 && <button type="button" className={secondary} onClick={() => setCount(count + 1)}>{t("addOption")}</button>}
        {count > 2 && <button type="button" className={secondary} onClick={() => setCount(count - 1)}>{t("removeOption")}</button>}
      </div>
      {invalid && <p role="alert" className="text-destructive">{t("dateError")}</p>}
      <button className={button} disabled={busy}>{t("createPoll")}</button>
    </form>;
}

function PollCard({ poll: p, data, userId, canManage, closed, run, busy, format, author }: {
  poll: Data["polls"][number]; data: Data; userId: string; canManage: boolean; closed: boolean;
  run: Run; busy: boolean; format: (s: string) => string; author: string;
}) {
  const t = useTranslations("Discussion");
  const options = data.options.filter(o => o.poll_id === p.id);
  const votes = data.votes.filter(v => v.poll_id === p.id);
  const [selected, setSelected] = useState(votes.filter(v => v.user_id === userId).map(v => v.option_id));
  const count = (id: string) => votes.filter(v => v.option_id === id).length;
  const max = Math.max(0, ...options.map(o => count(o.id)));
  return <article className="grid gap-3 rounded-2xl border bg-card p-5">
    <h2 className="text-xl font-bold">{p.question}</h2>
    <p className="text-sm text-muted-foreground">{author} · {closed ? t("closedLabel") : t("deadline")} {format(p.closes_at)}</p>
    {options.map(o => <div key={o.id} className="rounded-xl border p-3">
      <label className="flex items-start gap-3">
        <input className="mt-1" type={p.multiple ? "checkbox" : "radio"} name={p.id} disabled={closed || busy}
          checked={selected.includes(o.id)} onChange={e => setSelected(old => p.multiple
            ? e.target.checked ? [...old, o.id] : old.filter(id => id !== o.id) : [o.id])} />
        <span className="flex-1">{o.label}{o.starts_at && <span className="block text-xs text-muted-foreground">{format(o.starts_at)} – {o.ends_at && format(o.ends_at)} · {o.location}</span>}</span>
        <strong>{count(o.id)}</strong>
      </label>
      <div className="mt-2 h-1.5 overflow-hidden rounded bg-secondary"><div className="h-full bg-primary" style={{ width: `${votes.length ? count(o.id) / votes.length * 100 : 0}%` }} /></div>
      {closed && p.kind === "schedule" && canManage && !p.converted_at && max > 0 && count(o.id) === max &&
        <button className={secondary + " mt-2"} disabled={busy} onClick={() => void run("poll_event", { id: p.id, option: o.id })}>{t("createEvent")}</button>}
    </div>)}
    {!closed && <div className="flex gap-2">
      <button className={button} disabled={busy} onClick={() => void run("poll_vote", { id: p.id, options: selected })}>{t("vote")}</button>
      <button className={secondary} disabled={busy} onClick={() => { setSelected([]); void run("poll_vote", { id: p.id, options: [] }); }}>{t("clearVote")}</button>
    </div>}
    {p.converted_at && <p className="text-sm text-primary">{p.event_id ? t("eventCreated") : t("eventRemoved")}</p>}
  </article>;
}

function QuestionForm({ run, busy, question, tags = [] }: {
  run: Run; busy: boolean; question?: Data["questions"][number]; tags?: string[];
}) {
  const t = useTranslations("Discussion");
  const close = useCloseFormDialog();
  return <form className="grid gap-3" onSubmit={async e => {
    e.preventDefault();
    const form = e.currentTarget, fd = new FormData(form);
    const input = { title: fd.get("title"), body: fd.get("body"),
      tags: String(fd.get("tags") ?? "").split(",").map(s => s.trim()).filter(Boolean) };
    if (await run(question ? "question_edit" : "question_create", { ...input, ...(question ? { question: question.id } : {}) })) {
      if (!question) form.reset();
      close();
    }
  }}>
    <label className="field">{t("titleLabel")}<input className={field} name="title" required minLength={3} maxLength={160} defaultValue={question?.title} /></label>
    <label className="field">{t("body")}<textarea className={field + " min-h-28"} name="body" required minLength={3} maxLength={10000} defaultValue={question?.body} /></label>
    <label className="field">{t("tags")}<input className={field} name="tags" placeholder={t("tagHint")} defaultValue={tags.join(", ")} maxLength={204} /></label>
    <button className={button} disabled={busy}>{question ? t("save") : t("publish")}</button>
  </form>;
}

function VoteButtons({ value, score, busy, vote }: { value: number; score: number; busy: boolean; vote: (value: string) => void }) {
  const t = useTranslations("Discussion");
  return <div className="flex items-center gap-2">
    <button type="button" className={secondary} disabled={busy} aria-label={t("upvote")} aria-pressed={value === 1}
      onClick={() => vote(value === 1 ? "0" : "1")}>▲</button>
    <span className="text-sm font-semibold">{score}</span>
    <button type="button" className={secondary} disabled={busy} aria-label={t("downvote")} aria-pressed={value === -1}
      onClick={() => vote(value === -1 ? "0" : "-1")}>▼</button>
  </div>;
}

function Questions({ data, userId, admin, run, busy, error, name, format }: {
  data: Data; userId: string; admin: boolean; run: Run; busy: boolean; error: string;
  name: (id: string) => string; format: (s: string) => string;
}) {
  const t = useTranslations("Discussion");
  const [search, setSearch] = useState("");
  const tagsFor = (id: string) => data.links.filter(l => l.question_id === id)
    .flatMap(l => { const tag = data.tags.find(t => t.id === l.tag_id); return tag ? [tag.name] : []; });
  const query = search.trim().toLocaleLowerCase();
  const questions = data.questions.filter(q => [q.title, q.body, ...tagsFor(q.id)].join(" ").toLocaleLowerCase().includes(query));
  return <>
    <div><FormDialog title={t("newQuestion")} primary error={error ? t("failed") : undefined}>
      <QuestionForm run={run} busy={busy} />
    </FormDialog></div>
    <label className="field">{t("search")}<input className={field} type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={t("searchHint")} /></label>
    {!questions.length && <p className="text-muted-foreground">{t("noQuestions")}</p>}
    {questions.map(q => {
      const votes = data.qvotes.filter(v => v.question_id === q.id);
      const answers = data.answers.filter(a => a.question_id === q.id);
      const tags = tagsFor(q.id);
      return <article key={q.id} className="grid gap-4 rounded-2xl border bg-card p-5">
        <div>
          <h2 className="text-xl font-bold">{q.title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{name(q.author_id)} · {format(q.created_at)}</p>
        </div>
        <p className="whitespace-pre-wrap">{q.body}</p>
        <div className="flex flex-wrap gap-2">{tags.map(tag => <button key={tag} className="rounded-full bg-secondary px-3 py-1 text-xs" onClick={() => setSearch(tag)}>{tag}</button>)}</div>
        <VoteButtons value={votes.find(v => v.user_id === userId)?.value ?? 0} score={votes.reduce((n, v) => n + v.value, 0)}
          busy={busy} vote={value => void run("question_vote", { question: q.id, value })} />
        {(q.author_id === userId || admin) && <div className="flex flex-wrap gap-2">
          <FormDialog title={t("edit")} error={error ? t("failed") : undefined}><QuestionForm run={run} busy={busy} question={q} tags={tags} /></FormDialog>
          <button className={secondary} disabled={busy} onClick={() => {
            if (window.confirm(t("confirmDelete"))) void run("question_delete", { question: q.id });
          }}>{t("delete")}</button>
        </div>}
        <section className="grid gap-3 border-t pt-4">
          <h3 className="font-semibold">{t("answers")} ({answers.length})</h3>
          {answers.map(a => {
            const av = data.avotes.filter(v => v.answer_id === a.id);
            return <div key={a.id} className="grid gap-2 rounded-xl border p-4">
              <p className="text-xs text-muted-foreground">{name(a.author_id)} · {format(a.created_at)}</p>
              {q.accepted_answer_id === a.id && <strong className="text-sm text-primary">{t("accepted")}</strong>}
              <p className="whitespace-pre-wrap">{a.body}</p>
              <VoteButtons value={av.find(v => v.user_id === userId)?.value ?? 0} score={av.reduce((n, v) => n + v.value, 0)}
                busy={busy} vote={value => void run("answer_vote", { question: q.id, answer: a.id, value })} />
              {q.author_id === userId && <button className={secondary + " justify-self-start"} disabled={busy}
                onClick={() => void run("accept", { question: q.id, answer: a.id })}>{q.accepted_answer_id === a.id ? t("unaccept") : t("accept")}</button>}
              {(a.author_id === userId || admin) && <div className="flex flex-wrap gap-2">
                <FormDialog title={t("edit")} error={error ? t("failed") : undefined}>
                  <AnswerEditForm run={run} busy={busy} questionId={q.id} answerId={a.id} body={a.body} />
                </FormDialog>
                <button className={secondary} disabled={busy} onClick={() => {
                  if (window.confirm(t("confirmDelete"))) void run("answer_delete", { question: q.id, answer: a.id });
                }}>{t("delete")}</button>
              </div>}
            </div>;
          })}
          <form className="grid gap-2" onSubmit={async e => {
            e.preventDefault(); const form = e.currentTarget;
            if (await run("answer_create", { question: q.id, body: new FormData(form).get("body") })) form.reset();
          }}>
            <label className="field">{t("newAnswer")}<textarea className={field} name="body" required minLength={3} maxLength={10000} /></label>
            <button className={button} disabled={busy}>{t("answer")}</button>
          </form>
        </section>
      </article>;
    })}
  </>;
}

function AnswerEditForm({ run, busy, questionId, answerId, body }: {
  run: Run; busy: boolean; questionId: string; answerId: string; body: string;
}) {
  const t = useTranslations("Discussion"), close = useCloseFormDialog();
  return <form className="grid gap-3" onSubmit={async e => {
    e.preventDefault();
    if (await run("answer_edit", { question: questionId, answer: answerId, body: new FormData(e.currentTarget).get("body") })) close();
  }}>
    <label className="field">{t("body")}<textarea name="body" className={field} required minLength={3} maxLength={10000} defaultValue={body} /></label>
    <button className={button} disabled={busy}>{t("save")}</button>
  </form>;
}
