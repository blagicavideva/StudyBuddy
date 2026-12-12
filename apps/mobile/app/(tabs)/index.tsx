import { useEffect, useState } from "react";
import { Link } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Button, Card, Header, Loading, Notice, Page, SectionTitle, SmallLabel } from "../../components/ui";
import { api, DemoUser, reportError, StudyEvent, StudyGroup } from "../../lib/api";
import { colors } from "../../lib/theme";

export default function HomeScreen() {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [events, setEvents] = useState<StudyEvent[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      setError("");
      const current = await api<DemoUser>("/demo");
      const [groupData, eventData] = await Promise.all([
        api<StudyGroup[]>("/groups"),
        api<StudyEvent[]>(`/events?userId=${encodeURIComponent(current.id)}`),
      ]);
      setUser(current); setGroups(groupData); setEvents(eventData);
    } catch (e) { setError(reportError(e)); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  if (loading) return <Page><Loading /></Page>;
  return <Page><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
    <Header title={`Živjo, ${user?.displayName.split(" ")[0] ?? "študent"} 👋`} subtitle="Tvoj pregled študija na enem mestu" />
    {error ? <Notice error>{error} Zaženi API in podatkovno bazo ter osveži zaslon.</Notice> : null}
    <Card style={{ backgroundColor: colors.deep, borderColor: colors.deep }}>
      <SmallLabel>Ta teden</SmallLabel>
      <Text style={{ color: "white", fontSize: 22, fontWeight: "800", marginTop: 7 }}>Uči se skupaj.</Text>
      <Text style={{ color: "#D3E5DD", marginTop: 4 }}>Imaš {groups.length} študijskih skupin in {events.length} prihajajočih terminov.</Text>
      <Link href="/(tabs)/groups" asChild><Button title="Poglej moje skupine" secondary onPress={() => {}} /></Link>
    </Card>
    <SectionTitle>Moje skupine</SectionTitle>
    {groups.slice(0, 3).map((group) => <Link key={group.id} href={{ pathname: "/groups/[id]", params: { id: group.id } }} asChild>
      <Pressable><Card><SmallLabel>{group.subject}</SmallLabel><Text style={{ color: colors.ink, fontSize: 16, fontWeight: "800", marginTop: 6 }}>{group.name}</Text><Text style={{ color: colors.muted, marginTop: 4 }}>{group._count?.memberships ?? 0} članov · koda {group.joinCode}</Text></Card></Pressable>
    </Link>)}
    <SectionTitle>Prihajajoče</SectionTitle>
    {events.slice(0, 3).map((event) => <Card key={event.id}><SmallLabel>{new Date(event.startsAt).toLocaleString("sl-SI", { dateStyle: "medium", timeStyle: "short" })}</SmallLabel><Text style={{ color: colors.ink, fontWeight: "800", marginTop: 5 }}>{event.title}</Text><Text style={{ color: colors.muted, marginTop: 3 }}>{event.group.name}{event.location ? ` · ${event.location}` : ""}</Text></Card>)}
    {events.length === 0 && <Text style={{ color: colors.muted }}>Za zdaj ni prihajajočih skupnih terminov.</Text>}
    <View style={{ height: 12 }} />
  </ScrollView></Page>;
}
