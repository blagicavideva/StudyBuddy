import { useEffect, useState } from "react";
import { Link } from "expo-router";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Button, Card, Header, Loading, Notice, Page, SmallLabel } from "../../components/ui";
import { api, reportError, StudyGroup } from "../../lib/api";
import { colors } from "../../lib/theme";

export default function GroupsScreen() {
  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  async function load(search = query) {
    try { setError(""); setGroups(await api<StudyGroup[]>(`/groups?q=${encodeURIComponent(search)}`)); }
    catch (e) { setError(reportError(e)); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(""); }, []);
  return <Page><Header title="Študijske skupine" subtitle="Poišči ekipo ali ustvari novo" />
    <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
      <TextInput value={query} onChangeText={setQuery} placeholder="Predmet ali ime skupine" placeholderTextColor={colors.muted} onSubmitEditing={() => void load()} returnKeyType="search" style={{ flex: 1, height: 46, backgroundColor: "white", borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 12, color: colors.ink }} />
      <Button title="Išči" onPress={() => void load()} />
    </View>
    <Link href="/groups/new" asChild><Button title="＋ Ustvari skupino" onPress={() => {}} /></Link>
    {error ? <Notice error>{error}</Notice> : null}
    {loading ? <Loading /> : <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 14, paddingBottom: 28 }}>
      {groups.map((group) => <Link key={group.id} href={{ pathname: "/groups/[id]", params: { id: group.id } }} asChild>
        <Pressable><Card><SmallLabel>{group.subject}</SmallLabel><Text style={{ color: colors.ink, fontSize: 16, fontWeight: "800", marginTop: 6 }}>{group.name}</Text><Text style={{ color: colors.muted, marginTop: 5 }}>{group.description || "Študijska skupina"}</Text><Text style={{ color: colors.green, fontWeight: "700", marginTop: 10 }}>{group._count?.memberships ?? 0} članov · koda {group.joinCode}</Text></Card></Pressable>
      </Link>)}
      {!groups.length && <Text style={{ color: colors.muted, textAlign: "center", marginTop: 28 }}>Ni zadetkov. Poskusi drug predmet.</Text>}
    </ScrollView>}
  </Page>;
}
