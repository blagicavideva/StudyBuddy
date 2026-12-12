import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { JoinGroup } from "@/features/groups/join-controls";
import { Brand } from "@/components/layout/brand";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const { locale } = await params;
  const { code } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?next=${encodeURIComponent(`/join?code=${code ?? ""}`)}`);
  const t = await getTranslations("Groups");
  return (
    <main className="mx-auto grid min-h-screen max-w-lg content-center gap-6 p-6">
      <Brand />
      <section className="grid gap-5 rounded-2xl border bg-card p-7">
        <h1 className="text-2xl font-bold">{t("joinInvite")}</h1>
        <p className="text-muted-foreground">{t("inviteDescription")}</p>
        <JoinGroup initialCode={code} showCode />
      </section>
    </main>
  );
}
