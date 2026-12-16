import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
const env = Object.fromEntries(
  readFileSync("apps/web/.env.local", "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i), line.slice(i + 1)];
    }),
);
if (!env.NEXT_PUBLIC_SUPABASE_URL?.startsWith("http://127.0.0.1:"))
  throw new Error("This seed only supports local Supabase.");
const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});
const password = "StudyBuddy2026!";
const { data: existing } = await admin.auth.admin.listUsers();
for (const [email, name] of [
  ["ana@studybuddy.test", "Ana Novak"],
  ["marko@studybuddy.test", "Marko Kovač"],
]) {
  if (existing?.users.some((u) => u.email === email)) continue;
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: name, locale: "sl" },
  });
  if (error) throw error;
}
const { data: demoUsers } = await admin.auth.admin.listUsers();
const ana = demoUsers.users.find((user) => user.email === "ana@studybuddy.test"),
  marko = demoUsers.users.find((user) => user.email === "marko@studybuddy.test");
if (!ana || !marko) throw new Error("Missing demo users");
const demoGroups = [
  {
    id: "40000000-0000-4000-8000-000000000001",
    owner_id: ana.id,
    subject_id: "30000000-0000-4000-8000-000000000001",
    name: "Programiranje – skupaj do kolokvija",
    description: "Rešujemo vaje, delimo zapiske in se dogovorimo za skupno učenje.",
    visibility: "private",
  },
  {
    id: "40000000-0000-4000-8000-000000000002",
    owner_id: marko.id,
    subject_id: "30000000-0000-4000-8000-000000000002",
    name: "Podatkovne baze",
    description: "SQL, modeli in priprava na izpit.",
    visibility: "private",
  },
  {
    id: "40000000-0000-4000-8000-000000000003",
    owner_id: ana.id,
    subject_id: "30000000-0000-4000-8000-000000000003",
    name: "RVIR – projektna ekipa",
    description: "Zasebna skupina za dogovor o projektu.",
    visibility: "private",
  },
];
const { error: groupError } = await admin
  .from("groups")
  .upsert(demoGroups, { onConflict: "id", ignoreDuplicates: true });
if (groupError) throw groupError;
const { error: memberError } = await admin.from("group_members").upsert(
  [
    { group_id: demoGroups[0].id, user_id: ana.id, role: "owner" },
    { group_id: demoGroups[0].id, user_id: marko.id, role: "member" },
    { group_id: demoGroups[1].id, user_id: marko.id, role: "owner" },
    { group_id: demoGroups[1].id, user_id: ana.id, role: "member" },
    { group_id: demoGroups[2].id, user_id: ana.id, role: "owner" },
  ],
  { onConflict: "group_id,user_id", ignoreDuplicates: true },
);
if (memberError) throw memberError;
const { error: materialError } = await admin.from("materials").upsert(
  [
    {
      id: "50000000-0000-4000-8000-000000000001",
      group_id: demoGroups[0].id,
      subject_id: demoGroups[0].subject_id,
      author_id: ana.id,
      title: "Pregled vaj za kolokvij",
      kind: "note",
      resource_url: null,
      content:
        "# Skupni načrt\n\n- Ponovimo zanke in funkcije.\n- Rešimo naloge iz vaj.\n- Zapišemo vprašanja za naslednje srečanje.",
      topic: "Osnove",
      study_year: 2,
    },
    {
      id: "50000000-0000-4000-8000-000000000002",
      group_id: demoGroups[1].id,
      subject_id: demoGroups[1].subject_id,
      author_id: marko.id,
      title: "Dokumentacija PostgreSQL",
      kind: "link",
      content: "",
      resource_url: "https://www.postgresql.org/docs/",
      topic: "SQL",
      study_year: 2,
    },
  ],
  { onConflict: "id", ignoreDuplicates: true },
);
if (materialError) throw materialError;
console.log(
  "Local demo accounts ready: ana@studybuddy.test, marko@studybuddy.test; password: StudyBuddy2026!",
);
