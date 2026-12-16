# StudyBuddy: isti web v Expo Go

`apps/mobile` je samo tanek ovoj WebView za obstoječi `apps/web`.
Registracija, prijava, profil, skupine, klepet, dogodki in datoteke ostanejo v spletni kodi.
Stari ločeni mobilni zasloni in mobilni prijavni obrazec so odstranjeni.

V ignorirani `.env` nastavi `EXPO_PUBLIC_WEB_APP_URL` na naslov obstoječe spletne aplikacije.
`EXPO_PUBLIC_SUPABASE_URL` tukaj dovoli samo navigacijo potrditvene povezave; ni ločene mobilne prijave.
`EXPO_PUBLIC_TEST_MAILBOX_URL` v razvoju omogoči gumb za lokalni testni nabiralnik.
Expo ne potrebuje javnega ali skrivnega Supabase ključa.

Najprej zaženi lokalni Supabase in spletni strežnik po `apps/web/LOCAL_PROTOTYPE.md`.
Nato v `apps/mobile` zaženi `npx expo start --clear --go --port 8083`.
Skeniraj Expo QR v Expo Go. Telefon naj bo na istem Wi-Fi omrežju.

Za registracijo uporabi isti spletni obrazec. V ovoju odpri Testna e-pošta in potrdi svoj račun;
povezava ostane v istem WebView, kjer so shranjeni prijavni piškotki PKCE.
Seje se shranjujejo v običajno shrambo WebView; ni samodejne demo prijave in ni načina incognito.

Ovoj podpira nazaj, osvežitev in odpiranje zunanjih povezav.
Datoteke nalaga obstoječi spletni obrazec s sistemskim izbirnikom WebView.
Prenos gradiva uporabi prijavljeni spletni kontekst, nato sistemski meni za shranjevanje/deljenje.
Dovoljenja, shranjeno sejo po ponovnem zagonu in sistemski izbirnik je treba preveriti na fizični napravi.

To je lokalni prototip: računalnik mora ostati vklopljen. APK in gostovanje še nista pripravljena.
