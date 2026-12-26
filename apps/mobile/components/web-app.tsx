import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, BackHandler, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { downloadBridge } from "../lib/web-download-bridge";

const appUrl = process.env.EXPO_PUBLIC_WEB_APP_URL;
const mailboxUrl = __DEV__ ? process.env.EXPO_PUBLIC_TEST_MAILBOX_URL : undefined;
const authUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

export default function WebApp() {
  const webview = useRef<WebView<object>>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentUrl, setCurrentUrl] = useState(appUrl);
  const [webviewKey, setWebviewKey] = useState(0);
  const visibleUrl = useRef(appUrl);
  const sharingFile = useRef(false);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!canGoBack) return false;
      webview.current?.goBack(); return true;
    });
    return () => subscription.remove();
  }, [canGoBack]);

  if (!appUrl) return <SafeAreaView style={styles.page}><Text>Manjka EXPO_PUBLIC_WEB_APP_URL v apps/mobile/.env.</Text></SafeAreaView>;
  const origin = new URL(appUrl).origin;
  const allowedOrigins = [appUrl, mailboxUrl, authUrl].filter(Boolean).map(url => new URL(url!).origin);

  function navigate(url: string) {
    setError("");
    if (currentUrl === url) {
      if (visibleUrl.current === url) webview.current?.reload();
      else setWebviewKey(key => key + 1);
    } else {
      setCurrentUrl(url);
    }
  }

  function allowNavigation(url: string) {
    if (url === "about:blank" || url === "about:srcdoc") return true;
    try {
      const target = new URL(url);
      if (allowedOrigins.includes(target.origin)) return true;
      if (["https:", "http:", "mailto:", "tel:"].includes(target.protocol)) {
        void Linking.openURL(url).catch(() => Alert.alert("Povezava", "Povezave ni mogoče odpreti."));
      }
    } catch { /* Reject unsupported URLs. */ }
    return false;
  }

  async function onMessage(event: WebViewMessageEvent) {
    if (sharingFile.current) return;
    let file: File | undefined;
    try {
      if (new URL(event.nativeEvent.url).origin !== origin) return;
      const message = JSON.parse(event.nativeEvent.data);
      if (message.type === "file-error") throw new Error(message.message);
      if (message.type !== "file") return;
      if (!["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(message.mime)
        || typeof message.base64 !== "string" || message.base64.length > 14 * 1024 * 1024) throw new Error("Nepodprta datoteka.");
      sharingFile.current = true;
      if (!await Sharing.isAvailableAsync()) throw new Error("Shranjevanje datotek ni na voljo na tej napravi.");
      const name = String(message.name || "gradivo").replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 100);
      file = new File(Paths.cache, `${Date.now()}-${name}`);
      await file.write(message.base64, { encoding: "base64" });
      await Sharing.shareAsync(file.uri, { mimeType: message.mime, dialogTitle: "Shrani ali deli gradivo" });
    } catch (e) { Alert.alert("Prenos datoteke", e instanceof Error ? e.message : "Prenos ni uspel."); }
    finally { if (file?.exists) file.delete(); sharingFile.current = false; }
  }

  if (Platform.OS === "web") return <View style={styles.page}><Text onPress={() => void Linking.openURL(appUrl)}>Odpri isto aplikacijo: {appUrl}</Text></View>;

  return <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
    <View style={styles.toolbar}>
      <Pressable accessibilityLabel="Nazaj" disabled={!canGoBack} onPress={() => webview.current?.goBack()}><Text style={[styles.link, !canGoBack && styles.disabled]}>‹ Nazaj</Text></Pressable>
      <Pressable accessibilityLabel="StudyBuddy domov" onPress={() => navigate(appUrl)}><Text style={styles.title}>StudyBuddy</Text></Pressable>
      <Pressable accessibilityLabel="Osveži" onPress={() => { setError(""); webview.current?.reload(); }}><Text style={styles.link}>Osveži</Text></Pressable>
    </View>
    {mailboxUrl && <View style={styles.mailbar}>
      <Pressable onPress={() => navigate(mailboxUrl)}><Text style={styles.link}>Testna e-pošta</Text></Pressable>
      <Pressable onPress={() => navigate(appUrl)}><Text style={styles.link}>Nazaj v aplikacijo</Text></Pressable>
    </View>}
    {error ? <View style={styles.notice}><Text>{error}</Text><Pressable onPress={() => { setError(""); webview.current?.reload(); }}><Text style={styles.link}>Poskusi znova</Text></Pressable></View> : null}
    {loading && <ActivityIndicator accessibilityLabel="Nalaganje aplikacije" color="#26734D" style={styles.loading} />}
    <WebView<object> key={webviewKey} ref={webview} style={styles.webview} source={{ uri: currentUrl ?? appUrl }}
      sharedCookiesEnabled thirdPartyCookiesEnabled domStorageEnabled
      injectedJavaScript={downloadBridge(origin)} onMessage={event => void onMessage(event)}
      onShouldStartLoadWithRequest={request => allowNavigation(request.url)}
      onOpenWindow={event => { if (allowNavigation(event.nativeEvent.targetUrl)) navigate(event.nativeEvent.targetUrl); }}
      onNavigationStateChange={state => { visibleUrl.current = state.url; setCanGoBack(state.canGoBack); }}
      onLoadStart={() => setLoading(true)} onLoadEnd={() => setLoading(false)}
      onError={() => { setLoading(false); setError("Aplikacija ni dosegljiva. Preveri isto Wi-Fi omrežje in zagnan spletni strežnik na računalniku."); }}
      onHttpError={event => { if (event.nativeEvent.statusCode >= 500) setError("Spletni strežnik je vrnil napako. Poskusi znova."); }}
      allowsBackForwardNavigationGestures setSupportMultipleWindows={false}
    />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FAFBF8" },
  toolbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: "#DDE5DD" },
  title: { fontWeight: "800", color: "#20322D", fontSize: 16 },
  link: { color: "#26734D", paddingVertical: 8, fontWeight: "600" },
  disabled: { opacity: 0.35 },
  mailbar: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16, backgroundColor: "#EDF5ED" },
  webview: { flex: 1 }, loading: { paddingVertical: 6 }, notice: { padding: 16, backgroundColor: "#FCE8E6" },
});
