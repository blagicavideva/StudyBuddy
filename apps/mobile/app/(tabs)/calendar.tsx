import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Button, Card, Field, Header, Notice, Page, SectionTitle, SmallLabel } from "../../components/ui";
import { api, DemoUser, reportError, StudyEvent, StudyGroup } from "../../lib/api";
import { colors } from "../../lib/theme";

export default function CalendarScreen() {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [events, setEvents] = useState<StudyEvent[]>([]);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [groupId, setGroupId] = useState("");
  async function load() {
    try {
      const demo = await api<DemoUser>("/demo"); setUser(demo);
      const [eventData, groupData] = await Promise.all([api<StudyEvent[]>(`/events?userId=${encodeURIComponent(demo.id)}`), api<StudyGroup[]>("/groups")]);
      setEvents(eventData); setGroups(groupData); if (!groupId && groupData.length) setGroupId(groupData[0].id);
      setError("");
    } catch (e) { setError(reportError(e)); }
  }
  useEffect(() => { void load(); }, []);
  async function addEvent() {
    if (!user || !groupId) return setError("Najprej izberi skupino.");
    const parsedDate = new Date(date.replace(" ", "T"));
    if (!title.trim() || Number.isNaN(parsedDate.getTime())) return setError("Vnesi naslov in datum v obliki 2026-12-15 17:00.");
    try {
      await api(`/groups/${groupId}/events`, { method: "POST", body: JSON.stringify({ creatorId: user.id, title, startsAt: parsedDate.toISOString(), location }) });
      setTitle(""); setDate(""); setLocation(""); setNotice("Termin je dodan v koledar."); setError(""); await load();
    } catch (e) { setError(reportError(e)); }
  }
  return <Page><Header title="Koledar" subtitle="Skupni termini tvojih skupin" /><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
    {error ? <Notice error>{error}</Notice> : null}{notice ? <Notice>{notice}</Notice> : null}
    <SectionTitle>Dodaj termin</SectionTitle>
    <Card>
      <Text style={{ color: colors.muted, fontSize: 12, fontWeight: "700", marginBottom: 8 }}>Izberi skupino</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 12 }}>{groups.map((group) => <Pressable key={group.id} onPress={() => setGroupId(group.id)} style={{ backgroundColor: group.id === groupId ? colors.green : colors.mint, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 }}><Text style={{ color: group.id === groupId ? "white" : colors.deep, fontSize: 12, fontWeight: "700" }}>{group.subject}</Text></Pressable>)}</View>
      <Field label="Naslov" value={title} onChangeText={setTitle} placeholder="Skupno učenje" />
      <Field label="Datum in ura" value={date} onChangeText={setDate} placeholder="2026-12-15 17:00" />
      <Field label="Lokacija" value={location} onChangeText={setLocation} placeholder="Knjižnica ali splet" />
      <Button title="Dodaj termin" onPress={() => void addEvent()} />
    </Card>
    <SectionTitle>Prihajajoči termini</SectionTitle>
    {events.map((event) => <Card key={event.id}><SmallLabel>{new Date(event.startsAt).toLocaleString("sl-SI", { dateStyle: "full", timeStyle: "short" })}</SmallLabel><Text style={{ color: colors.ink, fontSize: 16, fontWeight: "800", marginTop: 5 }}>{event.title}</Text><Text style={{ color: colors.muted, marginTop: 3 }}>{event.group.subject} · {event.location || "Lokacija ni določena"}</Text>{event.description ? <Text style={{ color: colors.muted, marginTop: 5 }}>{event.description}</Text> : null}</Card>)}
    {!events.length && <Text style={{ color: colors.muted }}>Koledar je prazen. Dodaj prvi skupni termin.</Text>}
  </ScrollView></Page>;
}
