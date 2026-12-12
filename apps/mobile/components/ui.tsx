import type { PropsWithChildren, ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import { colors } from "../lib/theme";

export function Page({ children }: PropsWithChildren) {
  return <View style={styles.page}>{children}</View>;
}

export function Header({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return <View style={styles.header}><View style={{ flex: 1 }}><Text style={styles.title}>{title}</Text>{subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}</View>{right}</View>;
}

export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({ title, onPress, secondary, disabled }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.button, secondary && styles.secondary, pressed && styles.pressed, disabled && styles.disabled]}><Text style={[styles.buttonText, secondary && styles.secondaryText]}>{title}</Text></Pressable>;
}

export function Field({ label, value, onChangeText, placeholder, multiline, keyboardType }: { label: string; value: string; onChangeText: (value: string) => void; placeholder?: string; multiline?: boolean; keyboardType?: "default" | "email-address" | "url" }) {
  return <View style={styles.fieldWrap}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} multiline={multiline} keyboardType={keyboardType} autoCapitalize={keyboardType === "email-address" ? "none" : "sentences"} style={[styles.input, multiline && styles.multiline]} /></View>;
}

export function Notice({ children, error }: PropsWithChildren<{ error?: boolean }>) {
  return <View style={[styles.notice, error && styles.errorNotice]}><Text style={[styles.noticeText, error && { color: colors.error }]}>{children}</Text></View>;
}

export function Loading() {
  return <View style={styles.loading}><ActivityIndicator color={colors.green} /><Text style={styles.subtitle}>Nalaganje …</Text></View>;
}

export function SectionTitle({ children }: PropsWithChildren) {
  return <Text style={styles.section}>{children}</Text>;
}

export function SmallLabel({ children }: PropsWithChildren) {
  return <Text style={styles.smallLabel}>{children}</Text>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper, paddingHorizontal: 18, paddingTop: 16 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 18 },
  title: { color: colors.ink, fontSize: 26, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 4, lineHeight: 19 },
  card: { backgroundColor: colors.card, borderRadius: 16, borderColor: colors.line, borderWidth: 1, padding: 16, marginBottom: 12 },
  button: { minHeight: 46, justifyContent: "center", alignItems: "center", backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 16, marginTop: 10 },
  secondary: { backgroundColor: colors.mint, borderColor: colors.line, borderWidth: 1 },
  buttonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  secondaryText: { color: colors.deep },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.5 },
  fieldWrap: { marginBottom: 8 },
  label: { color: colors.muted, fontSize: 12, fontWeight: "700", marginBottom: 6 },
  input: { minHeight: 46, borderColor: colors.line, borderWidth: 1, borderRadius: 11, backgroundColor: colors.card, color: colors.ink, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  multiline: { minHeight: 92, textAlignVertical: "top" },
  notice: { backgroundColor: colors.mint, padding: 12, borderRadius: 12, marginBottom: 12 },
  errorNotice: { backgroundColor: "#FBECEA" },
  noticeText: { color: colors.deep, fontSize: 13, lineHeight: 19 },
  loading: { gap: 8, alignItems: "center", padding: 28 },
  section: { color: colors.ink, fontSize: 17, fontWeight: "800", marginTop: 12, marginBottom: 10 },
  smallLabel: { color: colors.green, fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.7 },
});
