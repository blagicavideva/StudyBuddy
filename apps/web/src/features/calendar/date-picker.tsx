"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { EventForm } from "./event-form";

export function CalendarDate({ day, label, accessibleLabel, className, labelClassName }: {
  day: string; label: string; accessibleLabel?: string; className?: string; labelClassName?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const t = useTranslations("Calendar");
  useEffect(() => { if (open) dialog.current?.showModal(); }, [open]);
  return <>
    <button type="button" className={className} aria-label={t("addOnDate", { date: accessibleLabel ?? label })}
      onClick={() => setOpen(true)}><span className={labelClassName}>{label}</span></button>
    {open && <dialog ref={dialog} onClose={() => setOpen(false)} className="m-auto max-h-[90dvh] w-[min(92vw,32rem)] overflow-auto rounded-2xl border bg-card p-5 text-card-foreground shadow-xl backdrop:bg-black/40">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold">{t("add")} · {day}</h2>
        <button type="button" className="rounded-lg border px-3 py-1" onClick={() => dialog.current?.close()}>{t("close")}</button>
      </div>
      <EventForm initial={{ id: "", title: "", description: "", location: "", start: day + "T09:00", end: day + "T10:00" }}
        onSaved={() => dialog.current?.close()} />
      <Link href={`/calendar?date=${day}&view=day`} onClick={() => dialog.current?.close()}
        className="mt-4 inline-block text-sm font-semibold text-primary">{t("openDay")}</Link>
    </dialog>}
  </>;
}
