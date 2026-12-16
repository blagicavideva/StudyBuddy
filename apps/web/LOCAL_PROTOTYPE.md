# Lokalni prototip StudyBuddy

Uporablja se obstoječi `apps/web`, lokalni Supabase in lokalni testni nabiralnik.
Ni objave v oblak, zunanjih računov ali plačljivih storitev.

## Odpiranje

- Računalnik in telefon: http://164.8.160.239:3101/sl
- Registracija: http://164.8.160.239:3101/sl/register
- Testna e-pošta: http://164.8.160.239:54324

Na obeh napravah uporabi isti zgornji naslov. Telefon mora biti v istem Wi-Fi
omrežju; računalnik in Docker Desktop morata ostati vklopljena.
To je lokalni HTTP razvojni prototip. Uporabi geslo, ki ga ne uporabljaš drugje.

Ustvari svoj račun. Potrditveno sporočilo se ujame v lokalnem testnem nabiralniku
in se ne pošlje v pravi e-poštni predal. Poišči sporočilo za svoj e-naslov in
povezavo odpri v istem brskalniku na isti napravi, kjer si se registriral.
Enako velja za obnovitev gesla (obstoječi PKCE prijavni tok).

## Ista aplikacija v Expo Go

`apps/mobile` zdaj samo prikaže ta isti spletni vmesnik v WebView. V `apps/mobile`
zaženi `npx expo start --clear --go --port 8083` in skeniraj Expo QR.
Za potrditev registracije uporabi gumb **Testna e-pošta** v ovoju, da povezava
ostane v istem WebView in ohrani potrditvene piškotke. To ni ločena registracija.

Ni samodejne demo prijave. Ne zaganjaj `npm run seed:web` ali `npm run db:seed`.
Prejšnji razvojni demo vnosi v bazi niso izbrisani; nov uporabnik zaradi
zasebnih skupin in RLS nima dostopa do njihove vsebine. Univerze, fakultete,
programi in predmeti so potreben katalog, ne demo vsebina.

## Ponovni zagon

Iz korena projekta zaženi `npm run supabase:start`. Nato v `apps/web`:

```powershell
npx next dev --hostname 0.0.0.0 --port 3101
```

Če se Wi-Fi IPv4 naslov računalnika spremeni, uskladi javne URL-je v ignorirani
`apps/web/.env.local` in `supabase/config.jsonc` (`auth.site_url`,
`auth.external_url`, `auth.additional_redirect_urls`). Supabase ponovno zaženi
z `npm run supabase:stop` in `npm run supabase:start`; podatkovne baze ne resetiraj.
Ponovno zaženi tudi spletni strežnik in uporabi nov naslov oziroma QR.
Skrivni ključ ostane v ignorirani `.env.local`; ne kopiraj ga v izvorno kodo.

## Preverjanje

Iz korena projekta:

```powershell
npm run lint -w @studybuddy/web
npm run test:web
$env:PLAYWRIGHT_BASE_URL='http://164.8.160.239:3101'
$env:PLAYWRIGHT_CHANNEL='chrome'
npm run test:e2e -w @studybuddy/web
```

Brskalniški testi ustvarijo začasne lokalne račune in vsebine, ki jih po testu
odstranijo. Test registracije uporablja pravi obrazec in potrditveno sporočilo.
Testi skupin uporabljajo ločena začasna računa in pravo prijavo Supabase.
Mobilni pogled v testu ne nadomešča preverjanja na fizičnem telefonu.
