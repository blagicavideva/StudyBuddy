import { Tabs } from "expo-router";
import { Text } from "react-native";
import { colors } from "../../lib/theme";

const symbols: Record<string, string> = { index: "⌂", groups: "◎", calendar: "▦", profile: "◉" };

export default function TabLayout() {
  return <Tabs screenOptions={({ route }) => ({
    headerShown: false,
    tabBarActiveTintColor: colors.green,
    tabBarInactiveTintColor: colors.muted,
    tabBarStyle: { height: 66, paddingTop: 7, paddingBottom: 8, backgroundColor: "#FFFFFF", borderTopColor: colors.line },
    tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
    tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20, fontWeight: "700" }}>{symbols[route.name] ?? "•"}</Text>,
  })}>
    <Tabs.Screen name="index" options={{ title: "Domov" }} />
    <Tabs.Screen name="groups" options={{ title: "Skupine" }} />
    <Tabs.Screen name="calendar" options={{ title: "Koledar" }} />
    <Tabs.Screen name="profile" options={{ title: "Profil" }} />
  </Tabs>;
}
