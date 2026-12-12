import { useEffect, useState } from "react";
import { ScrollView, Text } from "react-native";
import { Button, Card, Field, Header, Notice, Page, SmallLabel } from "../../components/ui";
import { api, DemoUser, reportError } from "../../lib/api";
import { colors } from "../../lib/theme";

export default function ProfileScreen() {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [name, setName] = useState("");
  const [faculty, setFaculty] = useState("");
  const [programme, setProgramme] = useState("");
  const [studyYear, setStudyYear] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => { void api<DemoUser>("/demo").then((demo) => { setUser(demo); setName(demo.displayName); setFaculty(demo.faculty); setProgramme(demo.programme); setStudyYear(demo.studyYear); }).catch((e) => setError(reportError(e))); }, []);
  async function save() {
    if (!user) return;
    try {
      const updated = await api<DemoUser>(`/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ displayName: name, faculty, programme, studyYear }) });
      setUser(updated); setNotice("Profil je shranjen."); setError("");
    } catch (e) { setError(reportError(e)); }
  }
  return <Page><Header title="Moj profil" subtitle="Uredi svoje študijske podatke" /><ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
    {error ? <Notice error>{error}</Notice> : null}{notice ? <Notice>{notice}</Notice> : null}
    <Card><SmallLabel>Študentski račun</SmallLabel><Text style={{ color: colors.ink, fontSize: 18, fontWeight: "800", marginTop: 6 }}>{user?.displayName ?? "Nalaganje …"}</Text><Text style={{ color: colors.muted, marginTop: 3 }}>{user?.email}</Text></Card>
    <Field label="Ime in priimek" value={name} onChangeText={setName} />
    <Field label="Fakulteta" value={faculty} onChangeText={setFaculty} />
    <Field label="Študijski program" value={programme} onChangeText={setProgramme} />
    <Field label="Letnik" value={studyYear} onChangeText={setStudyYear} />
    <Button title="Shrani profil" onPress={() => void save()} disabled={!user} />
    <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 18 }}>To je razvojni demo račun. Prijava in zaščita uporabniških računov še nista vključeni.</Text>
  </ScrollView></Page>;
}
