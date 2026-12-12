import { useState } from "react";
import { router } from "expo-router";
import { ScrollView, Text } from "react-native";
import { Button, Field, Notice, Page } from "../../components/ui";
import { api, DemoUser, reportError, StudyGroup } from "../../lib/api";

export default function NewGroupScreen() {
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  async function create() {
    try {
      const user = await api<DemoUser>("/demo");
      const group = await api<StudyGroup>("/groups", { method: "POST", body: JSON.stringify({ name, subject, description, ownerId: user.id }) });
      router.replace({ pathname: "/groups/[id]", params: { id: group.id } });
    } catch (e) { setError(reportError(e)); }
  }
  return <Page><ScrollView contentContainerStyle={{ paddingTop: 22, paddingBottom: 30 }}>
    <Text style={{ color: "#20322D", fontSize: 25, fontWeight: "800", marginBottom: 8 }}>Ustvari študijsko skupino</Text>
    <Text style={{ color: "#74827C", marginBottom: 20 }}>Skupina bo vidna vsem študentom, pridružijo pa se ji lahko s kodo.</Text>
    {error ? <Notice error>{error}</Notice> : null}
    <Field label="Ime skupine" value={name} onChangeText={setName} placeholder="Priprava na kolokvij" />
    <Field label="Predmet" value={subject} onChangeText={setSubject} placeholder="Programiranje 1" />
    <Field label="Opis" value={description} onChangeText={setDescription} placeholder="Kaj boste skupaj predelali?" multiline />
    <Button title="Ustvari skupino" onPress={() => void create()} />
  </ScrollView></Page>;
}
