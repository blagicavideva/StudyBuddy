"use client";
import { useSyncExternalStore, type ComponentPropsWithoutRef } from "react";
import { useTranslations } from "next-intl";
const subscribe = () => () => {};
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
type Props = Omit<ComponentPropsWithoutRef<"form">, "method"> & { busy?: boolean; allowInputBeforeHydration?: boolean };
export function ClientForm({ children, busy = false, allowInputBeforeHydration = false, ...props }: Props) {
  const ready = useHydrated(),
    t = useTranslations("Common");
  return (
    <form {...props} method="post">
      <noscript>
        <p>{t("enableJs")}</p>
      </noscript>
      <fieldset className="contents" disabled={(!ready && !allowInputBeforeHydration) || busy}>
        {children}
      </fieldset>
    </form>
  );
}
