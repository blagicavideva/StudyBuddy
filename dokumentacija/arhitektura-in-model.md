# Arhitektura in podatkovni model

## Nova spletna različica

Potrjena nova arhitektura je Next.js App Router + TypeScript + Tailwind CSS + shadcn/ui v `apps/web` ter Supabase za Auth, PostgreSQL, Storage in Realtime. `next-intl` upravlja poti `/sl` in `/en` ter oba slovarja. Lokalna konfiguracija Supabase CLI v3 je v `supabase/config.jsonc`; SQL migracije so v `supabase/migrations`.

Osnovne tabele so `universities`, `faculties`, `programs`, `subjects`, `program_subjects`, `profiles`, `user_subjects` in `study_preferences`. Profil ima isti UUID kot račun v `auth.users`. Katalog je berljiv tudi neprijavljenim uporabnikom; osebni podatki ostanejo omejeni z RLS. Profil, izbrani predmeti in nastavitve so dostopni samo lastniku. Potrditve e-pošte in obnovo gesel izvaja Supabase Auth.

Avatarji so v zasebnem Storage bucketu. Odjemalec datotek ne nalaga neposredno: strežniška pot preveri sejo, velikost in prepoznavni podpis vrste datoteke, nato uporabi strežniški ključ za zapis v uporabnikovo mapo. Ključ ostane na strežniku. Profil in izbira predmetov se shranita v eni transakciji prek funkcije `update_student_profile` z uporabnikovimi pravili RLS.

```mermaid
flowchart LR
  B[Brskalnik / iPad] --> N[Next.js<br/>Strani in strežniške akcije]
  N --> A[Supabase Auth]
  N --> D[(Supabase PostgreSQL + RLS)]
  N --> S[Zasebna shramba avatarjev]
  A --> M[Lokalna testna e-pošta]
```

Spodaj je arhitektura dosedanjega Expo/Express prototipa. Ta aplikacija ostaja v repozitoriju kot ločena predhodna različica.

### Zaključena faza 2

Dodane so tabele `groups`, `group_members`, `group_invites`, `materials`, `saved_materials` in `personal_notes`, vse z RLS. Vse študijske skupine so zasebne: funkcija `discover_groups` vrne samo skupine trenutnega člana, pridružitev pa zahteva veljavno, nepreklicano in nepretečeno kodo. Kode se v bazi hranijo zgoščene; nečlani ne morejo brati skupine, povabil, gradiv ali drugih skupinskih vsebin. Lastnik in administrator lahko ustvarita ali prekličeta povabilo.

Ustvarjanje in spremembe članstva potekajo prek transakcijskih funkcij, ki preverjajo sejo ter vloge `owner`, `admin` in `member`. Lastnik pred odhodom prenese lastništvo. Povabila imajo shranjeno samo zgoščeno kodo, veljavnost 7 dni in največ 20 pridružitev.

Datoteke gradiv so v zasebnem bucketu `materials`, pod potjo skupina/gradivo/datoteka. Strežnik preveri dejansko velikost (največ 10 MB), deklarirano vrsto in podpis PDF/PNG/JPEG/WebP. Metapodatki se zapišejo pod uporabnikovo sejo in RLS. Pri neuspešnem zapisu se naložena datoteka odstrani. Prenos in predogled ponovno preverita članstvo; odjemalec ne prejme strežniškega ključa. Markdown ne izvaja vdelanega HTML.

TypeScript tipi nastanejo z `npm run types:web`. Za preverjanje uporabniške izolacije so pripravljeni `scripts/verify-web-rls.mjs`, `scripts/verify-groups-rls.mjs` in `scripts/verify-tutors-rls.mjs`. Fazi 3 in 3b sta implementirani: skupine imajo skupinski koledar, klepet, obvestila in opravila.

### Katalog in tutorji

Migracija `20261211000500_catalog_tutors.sql` doda ustanove, različice predmetnikov, študentske izbire predmetov, tutorski profil, ponudbe, prošnje in predloge kataloga. `program_subjects` povezuje kanonični predmet z letnikom, semestrom, študijskim letom in oznako obveznosti oziroma smeri. Vse ponudbe tutorjev kažejo na ID te povezave. Migracije `00600` in `00700` dopolnijo iskanje in izklop tutorjevega profila.

Prošnje so vidne samo študentu in izbranemu tutorju. Tutor jih sprejme ali zavrne prek strežniške funkcije; sprejem znotraj transakcije ustvari eno zasebno skupino in članstvi tutorja ter študenta. Ponovni sprejem iste prošnje vrne isto skupino. Ostale funkcije skupine podedujejo obstoječa pravila članstva. Podrobnosti kataloga, vir in omejitve so v [katalog-feri.md](katalog-feri.md).

## Načrtovane tehnologije

| Plast              | Tehnologija                    | Vloga                                                            |
| ------------------ | ------------------------------ | ---------------------------------------------------------------- |
| Mobilni odjemalec  | Expo, React Native, TypeScript | Zasloni, navigacija in uporabniški tokovi                        |
| API                | Node.js, Express, TypeScript   | Validacija, poslovna pravila in REST vmesnik                     |
| Baza               | PostgreSQL                     | Trajna hramba uporabnikov, skupin in vsebine                     |
| Dostop do podatkov | Prisma ORM                     | Modeliranje, migracije in poizvedbe                              |
| Sodelovanje in CI  | GitHub, GitHub Actions         | Izvorna koda, Issues, pregled sprememb in avtomatska preverjanja |

To je bila začetna tehnološka odločitev na podlagi projektnega opisa. Trenutno stanje implementacije je opisano spodaj.

## Stanje implementacije

Mobilni odjemalec je vzpostavljen z Expo Router navigacijo. Povezuje se na REST API za profil, skupine, članstva, objave in skupne dogodke. API uporablja Prisma Client in PostgreSQL; lokalna baza se zažene z Docker Compose. CI uporablja svojo PostgreSQL storitev in izvaja migracije pred integracijskimi testi. Prijava in nadzor dostopa na ravni računa še nista implementirana; trenutni demo API zato ni primeren za javno objavo.

## Začetna arhitektura

```mermaid
flowchart LR
  U[Študent / tutor] --> APP[Mobilna aplikacija<br/>Expo + React Native]
  APP -->|HTTPS REST/JSON| API[API<br/>Node.js + Express]
  API --> ORM[Prisma ORM]
  ORM --> DB[(PostgreSQL)]
  API -. pozneje .-> N[Obvestila]
  API -. pozneje .-> F[Shramba datotek]
```

Odjemalec kliče API prek REST/JSON. API validira vnose in pri objavah ter dogodkih preveri članstvo v skupini, nato prek Prisma dostopa do PostgreSQL. Ker avtentikacija še ni implementirana, API trenutno zaupa poslanemu ID-ju uporabnika; preverjanje članstva zato ni varnostna zaščita za javno uporabo. Datoteke in push obvestila so zunanje integracije za poznejšo odločitev.

## Podatkovni model v trenutni implementaciji

```mermaid
erDiagram
  USER ||--o{ MEMBERSHIP : joins
  STUDY_GROUP ||--o{ MEMBERSHIP : has
  USER ||--o{ STUDY_GROUP : owns
  USER ||--o{ GROUP_POST : writes
  STUDY_GROUP ||--o{ GROUP_POST : contains
  USER ||--o{ STUDY_EVENT : creates
  STUDY_GROUP ||--o{ STUDY_EVENT : schedules

  USER {
    string id PK
    string email UK
    string display_name
    string faculty
    string programme
    string study_year
  }
  STUDY_GROUP {
    string id PK
    string owner_id FK
    string name
    string subject
    string description
    string join_code UK
    boolean is_open
  }
  MEMBERSHIP {
    string user_id PK,FK
    string group_id PK,FK
    datetime joined_at
  }
  GROUP_POST {
    string id PK
    string group_id FK
    string author_id FK
    string type
    string content
    string resource_url
    datetime created_at
  }
  STUDY_EVENT {
    string id PK
    string creator_id FK
    string group_id FK
    string title
    string description
    datetime starts_at
    string location
  }
```

Nova spletna shema je v `supabase/migrations`: `group_events` hrani termine z lokacijo in povezavo, `group_messages` sporočila, `group_tasks` opravila in `user_notifications` obvestila posameznemu članu. RLS preverja članstvo oziroma lastništvo obvestila; domena nalog in dogodkov ostane omejena na skupino. Expo API in Prisma del sta ločen starejši prototip.
