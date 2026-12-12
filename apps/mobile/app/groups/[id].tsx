import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { Linking, ScrollView, Text, View } from "react-native";
import { Button, Card, Field, Loading, Notice, Page, SectionTitle, SmallLabel } from "../../components/ui";
import { api, DemoUser, reportError, StudyGroup } from "../../lib/api";
import { colors } from "../../lib/theme";

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [group, setGroup] = useState<StudyGroup | null>(null);
  const [user, setUser] = useState<DemoUser | null>(null);
  const [content, setContent] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [postType, setPostType] = useState<"POST" | "QUESTION" | "MATERIAL">("POST");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  async function load() {
    try { const [demo, data] = await Promise.all([api<DemoUser>("/demo"), api<StudyGroup>(`/groups/${id}`)]); setUser(demo); setGroup(data); setError(""); }
    catch (e) { setError(reportError(e)); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [id]);
  const isMember = Boolean(group?.memberships?.some((membership) => membership.userId === user?.id));
  async function join() {
    if (!user || !group) return;
    try { await api(`/groups/${group.id}/join`, { method: "POST", body: JSON.stringify({ userId: user.id, joinCode: group.joinCode }) }); setNotice("Pridružila si se skupini."); await load(); }
    catch (e) { setError(reportError(e)); }
  }
  async function addPost() {
    if (!user || !group || !content.trim()) return;
    try {
      await api(`/groups/${group.id}/posts`, { method: "POST", body: JSON.stringify({ authorId: user.id, content, type: postType, resourceUrl: resourceUrl || undefined }) });
      setContent(""); setResourceUrl(""); setNotice(postType === "MATERIAL" ? "Gradivo je dodano." : "Objava je dodana."); await load();
    } catch (e) { setError(reportError(e)); }
  }
  if (loading) return <Page><Loading /></Page>;
  if (!group) return <Page>{error ? <Notice error>{error}</Notice> : null}</Page>;
  return <Page><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
    <SmallLabel>{group.subject}</SmallLabel>
    <Text style={{ color: colors.ink, fontSize: 25, fontWeight: "800", marginTop: 6 }}>{group.name}</Text>
    <Text style={{ color: colors.muted, marginTop: 7 }}>{group.description || "Skupni prostor za učenje in izmenjavo gradiv."}</Text>
    <Card style={{ marginTop: 14 }}><View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={{ color: colors.ink, fontWeight: "700" }}>{group.memberships?.length ?? 0} članov</Text><Text style={{ color: colors.green, fontWeight: "800" }}>Koda {group.joinCode}</Text></View>{!isMember ? <Button title="Pridruži se skupini" onPress={() => void join()} /> : null}</Card>
    {error ? <Notice error>{error}</Notice> : null}{notice ? <Notice>{notice}</Notice> : null}
    {isMember ? <>
      <SectionTitle>Dodaj v skupino</SectionTitle>
      <Card><View style={{ flexDirection: "row", gap: 7, flexWrap: "wrap" }}>{(["POST", "QUESTION", "MATERIAL"] as const).map((type) => <Text key={type} onPress={() => setPostType(type)} style={{ color: postType === type ? "white" : colors.green, backgroundColor: postType === type ? colors.green : colors.mint, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, fontSize: 12, fontWeight: "700" }}>{type === "POST" ? "Objava" : type === "QUESTION" ? "Vprašanje" : "Gradivo"}</Text>)}</View>
        <Field label={postType === "QUESTION" ? "Vprašanje" : postType === "MATERIAL" ? "Opis gradiva" : "Sporočilo"} value={content} onChangeText={setContent} placeholder="Napiši nekaj za skupino …" multiline />
        {postType === "MATERIAL" ? <Field label="Povezava (neobvezno)" value={resourceUrl} onChangeText={setResourceUrl} placeholder="https://…" keyboardType="url" /> : null}
        <Button title="Objavi" onPress={() => void addPost()} />
      </Card>
    </> : null}
    <SectionTitle>Objave in gradiva</SectionTitle>
    {group.posts?.map((post) => <Card key={post.id}><SmallLabel>{post.type === "QUESTION" ? "Vprašanje" : post.type === "MATERIAL" ? "Gradivo" : "Objava"} · {post.author.displayName}</SmallLabel><Text style={{ color: colors.ink, lineHeight: 21, marginTop: 6 }}>{post.content}</Text>{post.resourceUrl ? <Text onPress={() => void Linking.openURL(post.resourceUrl!)} style={{ color: colors.green, marginTop: 7, textDecorationLine: "underline" }}>{post.resourceUrl}</Text> : null}</Card>)}
    {!group.posts?.length ? <Text style={{ color: colors.muted }}>V skupini še ni objav.</Text> : null}
    <SectionTitle>Dogodki</SectionTitle>
    {group.events?.map((event) => <Card key={event.id}><SmallLabel>{new Date(event.startsAt).toLocaleString("sl-SI", { dateStyle: "medium", timeStyle: "short" })}</SmallLabel><Text style={{ color: colors.ink, fontWeight: "800", marginTop: 5 }}>{event.title}</Text>{event.location ? <Text style={{ color: colors.muted, marginTop: 3 }}>{event.location}</Text> : null}</Card>)}
  </ScrollView></Page>;
}
