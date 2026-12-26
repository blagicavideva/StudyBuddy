"use client";
import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarDays, MessageCircle, ListChecks } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { createEvent, createTask, sendMessage, completeTask } from "./actions";
import { FormDialog, useCloseFormDialog } from "@/components/form-dialog";

type EventRow = { id: string; title: string; description: string; starts_at: string; ends_at: string | null; location: string; meeting_url: string | null };
type MessageRow = { id: string; content: string; created_at: string; author_id: string; profiles: { display_name: string } | null };
type TaskRow = { id: string; title: string; description: string; due_at: string | null; completed_at: string | null; creator_id: string };
type Notice = { error?: string; success?: boolean };

function DialogActionForm({ run, action, children }: {
  run: (action: () => Promise<Notice>, onSuccess?: () => void) => void;
  action: (fd: FormData) => Promise<Notice>; children: React.ReactNode;
}) {
  const close = useCloseFormDialog();
  return <form className="grid gap-4" action={fd => run(() => action(fd), close)}>{children}</form>;
}

export function CollaborationPanel({ groupId, events, messages, tasks, myId, canCreateEvents }: {
  groupId: string; events: EventRow[]; messages: MessageRow[]; tasks: TaskRow[]; myId: string; canCreateEvents: boolean;
}) {
  const t = useTranslations("Collaboration"), locale = useLocale(), router = useRouter();
  const [busy, start] = useTransition(), [notice, setNotice] = useState<"saved" | "failed" | "">("");
  const [tab, setTab] = useState<"calendar" | "chat" | "tasks">("calendar");
  function run(action: () => Promise<Notice>, onSuccess?: () => void) {
    start(async () => {
      try {
        const result = await action();
        setNotice(result.success ? "saved" : "failed");
        if (result.success) { router.refresh(); onSuccess?.(); }
      } catch { setNotice("failed"); }
    });
  }
  const date = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  const tabs = [{ key: "calendar", icon: CalendarDays }, { key: "chat", icon: MessageCircle }, { key: "tasks", icon: ListChecks }] as const;
  return <section className="grid gap-5 rounded-2xl border bg-card p-4 sm:p-6">
    <div className="flex flex-wrap gap-2 rounded-2xl bg-secondary/60 p-2">
      {tabs.map(({ key, icon: Icon }) => <Button key={key} type="button" variant={tab === key ? "default" : "ghost"}
        aria-pressed={tab === key} onClick={() => { setTab(key); setNotice(""); }}><Icon aria-hidden />{t(key)}</Button>)}
    </div>
    {notice && <p role={notice === "failed" ? "alert" : "status"} className={`rounded-xl p-3 text-sm ${notice === "failed" ? "bg-destructive/10 text-destructive" : "bg-primary/10"}`}>{t(notice)}</p>}
    {tab === "calendar" && <div className="grid gap-5 md:grid-cols-2">
      <div className="grid content-start gap-3">
        {events.map(e => <article key={e.id} className="rounded-xl border p-4">
          <h3 className="font-bold">{e.title}</h3><p className="mt-1 text-sm">{date(e.starts_at)}{e.ends_at ? ` – ${date(e.ends_at)}` : ""}</p>
          {e.description && <p className="mt-2 text-sm text-muted-foreground">{e.description}</p>}
          {e.location && <p className="mt-2 text-sm">{e.location}</p>}
          {e.meeting_url && <a className="mt-2 inline-block text-sm text-primary underline" href={e.meeting_url} target="_blank" rel="noreferrer">{t("openMeeting")}</a>}
        </article>)}
        {!events.length && <p className="text-sm text-muted-foreground">{t("noEvents")}</p>}
      </div>
      {canCreateEvents && <div><FormDialog title={t("addEvent")} primary error={notice === "failed" ? t("failed") : undefined}><DialogActionForm run={run} action={fd => createEvent({
        groupId, title: fd.get("title"), description: fd.get("description"),
        startsAt: new Date(String(fd.get("startsAt"))).toISOString(),
        endsAt: fd.get("endsAt") ? new Date(String(fd.get("endsAt"))).toISOString() : "",
        location: fd.get("location"), meetingUrl: fd.get("meetingUrl"),
      })}>
        <label className="field">{t("title")}<input className="select" name="title" minLength={3} maxLength={120} required /></label>
        <label className="field">{t("description")}<textarea className="select" name="description" maxLength={2000} /></label>
        <label className="field">{t("start")}<input className="select" type="datetime-local" name="startsAt" required /></label>
        <label className="field">{t("end")}<input className="select" type="datetime-local" name="endsAt" /></label>
        <label className="field">{t("location")}<input className="select" name="location" maxLength={200} /></label>
        <label className="field">{t("meetingUrl")}<input className="select" name="meetingUrl" type="url" /></label>
        <Button disabled={busy}>{t("saveEvent")}</Button>
      </DialogActionForm></FormDialog></div>}
    </div>}
    {tab === "chat" && <div className="grid gap-4">
      <div className="grid max-h-96 gap-2 overflow-auto">
        {messages.map(m => <article key={m.id} className={`rounded-xl p-3 ${m.author_id === myId ? "bg-primary/10" : "bg-secondary/60"}`}>
          <p className="text-xs font-semibold">{m.author_id === myId ? t("you") : m.profiles?.display_name ?? t("member")} · {date(m.created_at)}</p>
          <p className="mt-1 whitespace-pre-wrap text-sm">{m.content}</p>
        </article>)}
        {!messages.length && <p className="text-sm text-muted-foreground">{t("noMessages")}</p>}
      </div>
      <form className="grid gap-3" action={fd => run(() => sendMessage({ groupId, content: fd.get("content") }))}>
        <label className="field">{t("message")}<textarea className="select" name="content" placeholder={t("messagePlaceholder")} maxLength={4000} required /></label>
        <Button disabled={busy} className="justify-self-end">{t("send")}</Button>
      </form>
      <p className="text-xs text-muted-foreground">{t("chatHelp")}</p>
    </div>}
    {tab === "tasks" && <div className="grid gap-5 md:grid-cols-2">
      <div className="grid content-start gap-2">
        {tasks.map(task => <article key={task.id} className="flex gap-3 rounded-xl border p-3">
          <input aria-label={t("complete", { title: task.title })} type="checkbox" checked={!!task.completed_at} disabled={busy}
            onChange={e => run(() => completeTask({ id: task.id, groupId, completed: e.target.checked }))} />
          <div><h3 className={`font-semibold ${task.completed_at ? "line-through opacity-60" : ""}`}>{task.title}</h3>
            {task.description && <p className="text-sm text-muted-foreground">{task.description}</p>}
            {task.due_at && <p className="mt-1 text-xs">{t("due")} · {date(task.due_at)}</p>}</div>
        </article>)}
        {!tasks.length && <p className="text-sm text-muted-foreground">{t("noTasks")}</p>}
      </div>
      <div><FormDialog title={t("addTask")} primary error={notice === "failed" ? t("failed") : undefined}><DialogActionForm run={run} action={fd => createTask({
        groupId, title: fd.get("title"), description: fd.get("description"),
        dueAt: fd.get("dueAt") ? new Date(String(fd.get("dueAt"))).toISOString() : "",
      })}>
        <label className="field">{t("taskTitle")}<input className="select" name="title" minLength={3} maxLength={160} required /></label>
        <label className="field">{t("details")}<textarea className="select" name="description" maxLength={2000} /></label>
        <label className="field">{t("due")}<input className="select" type="datetime-local" name="dueAt" /></label>
        <Button disabled={busy}>{t("add")}</Button>
      </DialogActionForm></FormDialog></div>
    </div>}
  </section>;
}
