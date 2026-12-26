"use client";
import { useTranslations } from "next-intl";
import { LayoutDashboard, UserRound, Settings, Users, Library, GraduationCap, Timer, CalendarDays } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
const items = [
  { href: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { href: "/calendar", key: "calendar", icon: CalendarDays },
  { href: "/pomodoro", key: "pomodoro", icon: Timer },
  { href: "/groups", key: "groups", icon: Users },
  { href: "/tutors", key: "tutors", icon: GraduationCap },
  { href: "/library", key: "library", icon: Library },
  { href: "/profile", key: "profile", icon: UserRound },
  { href: "/settings", key: "settings", icon: Settings },
];
export function AppNav({ mobile = false }: { mobile?: boolean }) {
  const t = useTranslations("Nav");
  const path = usePathname();
  return (
    <nav aria-label={t("menu")} className={cn(mobile ? "flex justify-around" : "grid gap-2")}>
      {items
        .filter((item) => !mobile || !["profile", "settings"].includes(item.key))
        .map(({ href, key, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={path.startsWith(href) ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors hover:bg-secondary",
              mobile && "flex-col gap-1 px-2 py-2 text-xs",
              path.startsWith(href)
                ? "bg-primary/10 text-primary dark:text-green-300"
                : "text-muted-foreground",
            )}
          >
            <Icon className="size-5" aria-hidden />
            {t(key)}
          </Link>
        ))}
    </nav>
  );
}
