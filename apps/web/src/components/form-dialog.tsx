"use client";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

const CloseContext = createContext<() => void>(() => {});
export function useCloseFormDialog() {
  return useContext(CloseContext);
}

export function FormDialog({ title, children, trigger, primary = false, error }: {
  title: string; children: ReactNode; trigger?: ReactNode; primary?: boolean; error?: string;
}) {
  const [open, setOpen] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const t = useTranslations("Common");
  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger asChild>
      <Button type="button" variant={primary ? "default" : "outline"}>{trigger ?? title}</Button>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
      <Dialog.Content ref={content} aria-describedby={undefined} onOpenAutoFocus={event => {
        const input = content.current?.querySelector<HTMLElement>("input:not([type=hidden]):not(:disabled), textarea:not(:disabled), select:not(:disabled)");
        if (input) { event.preventDefault(); input.focus(); }
      }}
        className="fixed inset-x-0 top-1/2 z-50 mx-auto max-h-[90dvh] w-[min(94vw,38rem)] -translate-y-1/2 overflow-y-auto rounded-2xl border bg-card p-5 text-card-foreground shadow-xl sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <Dialog.Title className="text-xl font-bold">{title}</Dialog.Title>
          <Dialog.Close asChild><Button type="button" variant="ghost" size="icon" aria-label={t("close")}><X aria-hidden /></Button></Dialog.Close>
        </div>
        <CloseContext.Provider value={() => setOpen(false)}>{children}</CloseContext.Provider>
        {error && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
