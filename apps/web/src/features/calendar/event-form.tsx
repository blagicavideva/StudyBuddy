"use client";
import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { changePersonalEvent, type CalendarActionState } from "./actions";
import { useCloseFormDialog } from "@/components/form-dialog";

type Values = { id: string; title: string; description: string; location: string; start: string; end: string };
export function EventForm({ initial, onSaved }: { initial: Values; onSaved?: () => void }) {
  const t = useTranslations("Calendar");
  const close = useCloseFormDialog();
  const [values, setValues] = useState(initial);
  const [state, action, pending] = useActionState(async (previous: CalendarActionState, form: FormData) => {
    const result = await changePersonalEvent(previous, form);
    if (result.success && !initial.id) setValues(initial);
    if (result.success) { close(); onSaved?.(); }
    return result;
  }, {});
  const change = (field: keyof Values, value: string) => setValues(old => ({ ...old, [field]: value }));
  const input = "select";
  return <form action={action} className="grid gap-3">
    <input type="hidden" name="id" value={initial.id} />
    <label className="field text-sm">{t("titleLabel")}<input className={input} name="title" minLength={3} maxLength={120} required value={values.title} onChange={e => change("title", e.target.value)} /></label>
    <label className="field text-sm">{t("description")}<textarea className={input} name="description" maxLength={2000} value={values.description} onChange={e => change("description", e.target.value)} /></label>
    <label className="field text-sm">{t("location")}<input className={input} name="location" maxLength={200} value={values.location} onChange={e => change("location", e.target.value)} /></label>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="field text-sm">{t("start")}<input className={input} name="start" type="datetime-local" required value={values.start} onChange={e => change("start", e.target.value)} /></label>
      <label className="field text-sm">{t("end")}<input className={input} name="end" type="datetime-local" required value={values.end} onChange={e => change("end", e.target.value)} /></label>
    </div>
    <div className="flex flex-wrap gap-2">
      <button className="rounded-xl bg-primary px-4 py-2 font-semibold text-primary-foreground" disabled={pending} name="intent" value="save">{t("save")}</button>
      {initial.id && <button type="submit" formNoValidate className="rounded-xl border px-4 py-2 text-destructive" disabled={pending} name="intent" value="delete"
        onClick={e => { if (!window.confirm(t("confirmDelete"))) e.preventDefault(); }}>{t("delete")}</button>}
    </div>
    {state.error && <p role="alert" className="text-sm text-destructive">{t(
      state.error === "date" ? "dateError" : state.error === "forbidden" ? "forbidden" : "failed"
    )}</p>}
    {state.success && <p role="status" className="text-sm text-primary">{t("saved")}</p>}
  </form>;
}
