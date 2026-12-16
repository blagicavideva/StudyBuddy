# StudyBuddy

## Ista aplikacija v brskalniku in Expo Go

`apps/web` je celotna aplikacija. `apps/mobile` je zdaj samo Expo WebView ovoj,
ki odpre ta isti spletni vmesnik; ločeni mobilni zasloni so odstranjeni.
Registracija, prijava in vse funkcije ostanejo v `apps/web`, brez samodejne demo prijave.
Za trenutni lokalni prototip glej [navodila za zagon](apps/web/LOCAL_PROTOTYPE.md)
in [Expo Go ovoj](apps/mobile/REAL_LOGIN.md). Spodnja arhivska navodila za demo
Expo/Express prototip ne veljajo za ta novi način zagona.

## Nova spletna aplikacija

Nova različica nastaja v `apps/web`: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Supabase in next-intl. Na telefonu ali iPadu se odpre v brskalniku. Slovenščina je privzeti jezik, angleščina je na voljo v nastavitvah.

**Faze 1, 2, 3 in 3b so implementirane** v spletni različici. Ob računih, profilu, skupinah in gradivih zdaj skupine vključujejo skupni koledar z lokacijo in povezavo, klepet, obvestila ter skupinski seznam opravil. Migracija in tipizirani dostop so v Supabase.

Študijske skupine so zasebne. Ob ustvarjanju izbereš predmet, ime in opis; druge študente povabiš s kodo, ki jo lahko lastnik ali administrator prekliče. Seznam in vsebine skupine so dostopni samo članom. Stare skupine so z migracijo pretvorjene v zasebne, njihove vsebine, članstva in povabila pa so ohranjeni.

### Zagon spletne različice

Potrebujete Node.js 22 in zagnan Docker Desktop. Iz korenske mape:

```powershell
npm install
npm run supabase:start
npm run migrate:web
npm run setup:web
npm run seed:web
npm run dev:web
```

Aplikacija: **http://localhost:3100**. Prvi zagon Supabase prenese Dockerjeve slike in zato lahko traja dlje. Konfiguracija CLI v3 je v `supabase/config.jsonc`, migracije v `supabase/migrations`, šifranti so vključeni v migracije (pred uporabo v povezavah).

`setup:web` iz lokalnega Supabase prebere ključe in jih zapiše v ignorirano datoteko `apps/web/.env.local`. Za ročno konfiguracijo uporabi `apps/web/.env.example`:

| Spremenljivka                          | Namen                                                                                              |
| -------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Naslov Supabase API-ja                                                                             |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Javni ključ odjemalca                                                                              |
| `NEXT_PUBLIC_SITE_URL`                 | Naslov aplikacije za potrditvene in obnovitvene povezave                                           |
| `SUPABASE_SECRET_KEY`                  | Strežniški ključ za preverjene prenose datotek in lokalni seed; nikoli ga ne izpostavite odjemalcu |

Demo računa: `ana@studybuddy.test` in `marko@studybuddy.test`, geslo `StudyBuddy2026!`. Seed je namenoma omejen na lokalni Supabase. Registracija zahteva potrditev e-pošte; lokalna testna sporočila se odprejo na **http://127.0.0.1:54324** in se ne pošiljajo v dejanske predale.

### Preverjanje spletne različice

```powershell
npm run lint -w @studybuddy/web
npm run test:web
npm run test:rls
npm run build:web
npx playwright install chromium
npm run test:e2e
```

Za brskalniške teste in preverjanje RLS morata Supabase in njegovo testno e-poštno orodje delovati. Če na Windows že imate Chrome, lahko uporabite `$env:PLAYWRIGHT_CHANNEL='chrome'` in preskočite prenos Chromiuma.

### Funkcionalnosti nove različice

Stanje spodaj velja za novo spletno različico. Zadnje lokalno preverjanje je uspešno zaključilo TypeScript/ESLint, produkcijsko gradnjo, 14 testov Vitest ter RLS teste za profile, skupine in tutorstvo. Pet brskalniških scenarijev (javni obrazci, mobilni prikaz, skupine in gradiva) je uspešnih. E-poštni callback brskalniškega testa je treba zagnati z lokalnim strežnikom in `NEXT_PUBLIC_SITE_URL=http://localhost:3100`; ta delovni računalnik trenutno uporablja obstoječi strežnik na 3100, ki preusmerja na naslov za QR dostop. GitHub Actions je pripravljen; rezultat prvega zagona na GitHubu je treba preveriti po pushu.

| Št. | Funkcionalnost                                                  | Stanje                                              |
| --- | --------------------------------------------------------------- | --------------------------------------------------- |
| 1   | Registracija, prijava, e-poštna potrditev, obnova gesla, odjava | Končano – faza 1                                    |
| 2   | Študentski profil, avatar, fakulteta, smer, letnik in predmeti  | Končano – faza 1                                    |
| 3   | Jezik SL/EN v profilu in piškotku                               | Končano – faza 1                                    |
| 4   | Skupine, povabila in upravljanje članov                         | Končano – faza 2                                    |
| 5   | Deljenje zapiskov, PDF-jev, slik in povezav                     | Končano – faza 2                                    |
| 6   | Skupni koledar                                                  | Implementirano – faza 3                             |
| 7   | Skupinski klepet                                                | Implementirano – faza 3; osvežitev ob nalaganju     |
| 8   | Obvestila v aplikaciji                                          | Implementirano – brez Web Push/e-pošte              |
| 9   | Pomodoro in statistika                                          | Prepuščeno drugemu članu                            |
| 10  | Iskanje učnega partnerja                                        | Prepuščeno drugemu članu                            |
| 11  | Ankete v skupini                                                | Prepuščeno drugemu članu                            |
| 12  | Skupinski seznam opravil                                        | Implementirano – faza 3b                            |
| 13  | Vprašanja in odgovori                                           | Prepuščeno drugemu članu                            |
| 14  | Iskanje, filtri in razvrščanje gradiv                           | Končano – faza 2                                    |
| 15  | Nastavitve načina učenja                                        | Profil in skupine končani; zahteve so del naloge 10 |
| 16  | Lokacija srečanja in povezava do srečanja                       | Implementirano – faza 3                             |
| 17  | Osebni zapiski in shranjena gradiva                             | Končano – faza 2                                    |
| 18  | Mednarodne učne sobe                                            | Poznejša razširitev                                 |
| 19  | Tutorji: katalog, profili, prošnje in zasebne učne skupine       | Implementirano za FERI IPT UN; katalog 2026/27      |
| 20  | Zasebna sporočila                                               | Poznejša razširitev                                 |
| 21  | Učne sobe                                                       | Poznejša razširitev                                 |
| 22  | Osebni koledar                                                  | Delni pregled skupinskih dogodkov na domači strani  |

Za štiri prepuščene naloge so pripravljena [navodila za drugega člana](dokumentacija/naloge-drugega-clana.md). Njihova implementacija ni del trenutnega razvoja.

Katalog in tutorski tok sta opisana v [dokumentaciji FERI IPT](dokumentacija/katalog-feri.md). Uporabnik ob registraciji ali v profilu izbere univerzo, fakulteto, program in predmete iz vseh letnikov; tutor lahko objavi ponudbo predmetov in prejema prošnje za srečanje. Razširitev je omejena na katalog FERI IPT UN za 2026/27, druge ustanove in programe je treba dodati po pregledu njihovih uradnih predmetnikov. Predlog kataloga se shrani v pregled in ne postane samodejno uradni podatek.

### Struktura spletnega dela

```text
apps/web/src/app/[locale]   lokalizirane strani in zaščiteni zasloni
apps/web/src/app/api        strežniške poti, npr. preverjanje datotek
apps/web/src/features       obrazci in logika po funkcionalnostih
apps/web/src/components     skupne komponente in shadcn/ui
apps/web/src/lib/supabase   strežniški in brskalniški odjemalci
apps/web/messages           sl.json in en.json
apps/web/tests              Vitest in Playwright
supabase/migrations        shema baze in RLS
supabase/seed.sql          mesto za dodatne lokalne testne podatke
scripts                    lokalni zagon, demo uporabniki in RLS preverjanje
```

<details>
<summary>Dosedanji Expo prototip, mockupi in začetna dokumentacija</summary>

StudyBuddy je mobilna aplikacija za študente, ki želijo organizirati učenje v skupinah in zbrati študijske informacije na enem mestu. Projekt razvijamo pri predmetu **Razvoj vseprisotnih informacijskih rešitev (RVIR)** v študijskem letu 2026/2027.

## Problem in cilj

Gradiva, dogovori in roki so pogosto razpršeni po različnih kanalih. StudyBuddy študentom pomaga najti skupino za predmet, sodelovati pri objavah in gradivih ter spremljati skupne študijske obveznosti.

## Implementiran prototip

- mobilna navigacija z zasloni Domov, Skupine, Koledar in Profil;
- ustvarjanje zasebnih študijskih skupin po predmetu in pridružitev z veljavno povabilno kodo;
- objave, vprašanja in gradiva v skupinah;
- urejanje študentskega profila;
- dodajanje in pregled skupnih dogodkov;
- REST API in PostgreSQL prek Prisma ORM, z demo podatki za lokalni zagon.

Prijava še ni zaščitena z geslom ali sejami. Pomodoro, tutorji, zasebna sporočila, push obvestila in napredne skupinske funkcije ostajajo razširitve.

## Prototipa

- [Prvotni prototip](prototip/index.html)
- [Alternativni vizualni prototip](prototip/alternativa.html)

Obe različici odprite v brskalniku. Alternativna različica ohranja iste tokove in interakcije ter prinaša drugo barvno paleto in oblikovalski slog. Prototipa za uporabo ne potrebujeta strežnika.

## Tehnologije

Expo, React Native in TypeScript tvorijo mobilni odjemalec. REST API uporablja Node.js in Express, podatkovna plast pa PostgreSQL in Prisma ORM. GitHub Actions zažene statično preverjanje TypeScript, integracijske teste s PostgreSQL ter gradnjo API-ja in spletnega paketa aplikacije.

## Lokalni zagon

Potrebujete Node.js 22 ali novejši in Docker Desktop.

```powershell
npm install
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/mobile/.env.example apps/mobile/.env
docker compose up -d db
npm run db:deploy
npm run db:seed
```

Nato odprite dva terminala v korenski mapi projekta:

```powershell
npm run dev:api
npm run dev:mobile
```

Expo prikaže QR-kodo za Expo Go; spletno različico lahko zaženete z `npm run web -w @studybuddy/mobile`. Na fizični napravi nastavite `EXPO_PUBLIC_API_URL` v `apps/mobile/.env` na lokalni IP računalnika namesto `localhost`.

Demo profil: `ana.novak@studybuddy.local`. V prototipu ni prave avtentikacije; namenjen je razvoju in predstavitvi z demo podatki.

### Preizkus na iPadu prek hotspota

Če lokalno omrežje ne dopušča povezave med napravama, pustite bazo in API zagnana ter v drugem terminalu uporabite:

```powershell
npm run dev:tunnel
```

V Expo Go uporabite isti Expo račun kot na računalniku ter skenirajte novo QR-kodo. Ukaz zažene Expo tunel na vratih 8082. Aplikacija in API uporabljata isti HTTPS naslov; aplikacija ga prebere iz Expo konfiguracije, zato nastavitev lokalnega IP-ja ni potrebna.

API posreduje razvojni strežnik samo v tem načinu. Ukaz ustvari nov naključni dostopni ključ, ki ga aplikacija samodejno pošlje pri API zahtevah. Diagnostično stanje je v ignorirani mapi `apps/mobile/.expo/`. Ključ je del razvojnega paketa in ne nadomešča prijave uporabnikov; tunel uporabljajte z demo podatki in ga po preizkusu ustavite s `Ctrl+C`. Ob ponovnem zagonu znova odprite projekt, da aplikacija prejme novi ključ.

## Preverjanja

```powershell
npm run lint
npm test
npm run build:api
npm run build:mobile
```

## Struktura repozitorija

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/
│   └── workflows/ci.yml
├── apps/
│   ├── api/
│   └── mobile/
├── docker-compose.yml
├── scripts/check-prototype.mjs
├── dokumentacija/
│   ├── diagram-primerov-uporabe.drawio
│   ├── diagram-primerov-uporabe.drawio.pdf
│   ├── nacrt.md
│   ├── arhitektura-in-model.md
│   ├── razvoj-in-odgovornosti.md
│   └── mockupi.md
└── prototip/
    ├── index.html
    └── alternativa.html
```

## Dokumentacija

- [Projektni načrt](dokumentacija/nacrt.md)
- [Diagram primerov uporabe (PDF)](dokumentacija/diagram-primerov-uporabe.drawio.pdf)
- [Mockupi in navigacija](dokumentacija/mockupi.md)
- [Arhitektura in podatkovni model](dokumentacija/arhitektura-in-model.md)
- [Načrt razvoja in odgovornosti](dokumentacija/razvoj-in-odgovornosti.md)

## Delo na projektu

Načrt je v [razvoju in odgovornostih](dokumentacija/razvoj-in-odgovornosti.md), konkretne naloge pa spremljamo v [GitHub Issues](https://github.com/blagicavideva/StudyBuddy/issues).

</details>
