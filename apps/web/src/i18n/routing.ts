import { defineRouting } from "next-intl/routing";
export const routing = defineRouting({
  locales: ["sl", "en"],
  defaultLocale: "sl",
  localeDetection: false,
});
export type Locale = (typeof routing.locales)[number];
