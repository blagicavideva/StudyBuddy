import { createClient } from "@/lib/supabase/server";

export async function discussionData(s: Awaited<ReturnType<typeof createClient>>, groupId: string) {
  const [polls, questions, tags, members, group, prefs] = await Promise.all([
    s.from("polls").select("*").eq("group_id", groupId).order("created_at", { ascending: false }),
    s.from("questions").select("*").eq("group_id", groupId).order("created_at", { ascending: false }),
    s.from("tags").select("*").eq("group_id", groupId),
    s.rpc("group_member_cards", { p_group_id: groupId }),
    s.from("groups").select("name,members_can_manage_events").eq("id", groupId).single(),
    s.from("pomodoro_settings").select("timezone").maybeSingle(),
  ]);
  for (const result of [polls, questions, tags, members, group]) if (result.error) throw new Error("Discussion unavailable");
  const ps = polls.data ?? [], qs = questions.data ?? [];
  const pids = ps.map(p => p.id), qids = qs.map(q => q.id);
  const [options, votes, answers, qvotes, links] = await Promise.all([
    pids.length ? s.from("poll_options").select("*").in("poll_id", pids).order("id") : Promise.resolve({ data: [], error: null }),
    pids.length ? s.from("poll_votes").select("*").in("poll_id", pids) : Promise.resolve({ data: [], error: null }),
    qids.length ? s.from("answers").select("*").in("question_id", qids).order("created_at") : Promise.resolve({ data: [], error: null }),
    qids.length ? s.from("question_votes").select("*").in("question_id", qids) : Promise.resolve({ data: [], error: null }),
    qids.length ? s.from("question_tags").select("*").in("question_id", qids) : Promise.resolve({ data: [], error: null }),
  ]);
  for (const result of [options, votes, answers, qvotes, links]) if (result.error) throw new Error("Discussion unavailable");
  const aids = (answers.data ?? []).map(a => a.id);
  const avotes = aids.length ? await s.from("answer_votes").select("*").in("answer_id", aids) : { data: [], error: null };
  if (avotes.error) throw new Error("Discussion unavailable");
  return { polls: ps, questions: qs, tags: tags.data ?? [], members: members.data ?? [], group: group.data,
    zone: prefs.data?.timezone ?? "Europe/Ljubljana", options: options.data ?? [], votes: votes.data ?? [],
    answers: answers.data ?? [], qvotes: qvotes.data ?? [], avotes: avotes.data ?? [], links: links.data ?? [] };
}
