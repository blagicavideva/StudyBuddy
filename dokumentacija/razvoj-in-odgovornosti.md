# Razvoj in odgovornosti

## Dogovor za spletno različico (Next.js in Supabase)

Po potrjenem načrtu nastaja nova aplikacija v `apps/web`. Dosedanji Expo/Express prototip ostaja ločen. Razvoj poteka po fazah; vsako fazo je treba zagnati in preveriti pred začetkom naslednje.

Drugemu članu ekipe so v celoti prepuščene štiri funkcionalnosti. Te niso del trenutne implementacije:

Podrobna merila sprejema in navodila za vključitev v projekt so v [nalogah za drugega člana](naloge-drugega-clana.md).

| Št. | Funkcionalnost           | Obseg za drugega člana                                                     | Odvisnosti                                                             |
| --- | ------------------------ | -------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 9   | Pomodoro                 | Nastavljivi intervali, zvok, shranjevanje sej, graf statistike             | Prijavljeni uporabnik, predmeti; `pomodoro_sessions`                   |
| 10  | Iskanje učnega partnerja | Zahteve, algoritem ujemanja, predlogi in povabila                          | Profili, predmeti, način učenja; `study_requests`, `study_invitations` |
| 11  | Ankete                   | Enojno/večkratno glasovanje, rok, realtime rezultati, dogodek iz rezultata | Članstvo in skupni koledar; `polls`, `poll_options`, `poll_votes`      |
| 13  | Vprašanja in odgovori    | Objave, odgovori, sprejeti odgovor, glasovanje, oznake in iskanje          | Članstvo in predmeti; `questions`, `answers`, glasovi in oznake        |

Vsaka od teh nalog vključuje zaslone v `features`, slovenske in angleške prevode, migracijo v `supabase/migrations`, RLS pravila in teste. Uporablja obstoječo Supabase sejo; ID-ja uporabnika ne zaupa iz obrazca. Skupinske vsebine so dostopne samo članom. Za migracije uporabi nov časovni žig in ne spreminjaj že uporabljenih migracij.

## Trenutni mejnik spletne različice

- **Faza 1: končana in preverjena.** Registracija, potrditev e-pošte, prijava/odjava, obnova gesla, profil, avatar, predmeti ter jezik SL/EN.
- **Faza 2: končana in preverjena.** Skupine, javni katalog, zasebna povabila s potekom, vloge in prenos lastništva, deljenje gradiv, filtri, predogledi datotek, zasebni zapiski in shranjena gradiva.
- **Fazi 3 in 3b: končani in lokalno preverjeni.** Skupinski koledar, klepet, obvestila in opravila uporabljajo RLS.
- **Katalog in tutorstvo: implementirano za FERI IPT UN 2026/27.** Vključuje večletni katalog, izbiro predmetov, ponudbe tutorjev, prošnje, odločanje ter idempotentno ustvarjanje zasebne skupine.
- **Faza 4: poznejše, še nedogovorjene razširitve.** Drugi član še pokriva funkcionalnosti 9, 10, 11 in 13.

Preverjeno v zadnjem lokalnem zagonu: TypeScript in ESLint, 14 unit testov, RLS profila, skupin in tutorstva ter produkcijska gradnja. Tutor RLS test preveri vse tri letnike, izbiro študenta in tutorja iz več letnikov, zasebnost prošenj, sprejem/zavrnitev in preprečevanje podvojenih skupin. Pet brskalniških scenarijev za javne obrazce, mobilni prikaz, skupine in gradiva je uspešnih. E-poštni callback test je v tem okolju blokiran, ker obstoječi strežnik na vratih 3100 za potrditev uporablja zunanji QR naslov; za test naj bodo vrata 3100 prosta in callback nastavljen na `http://localhost:3100`. CI je nastavljen; rezultat GitHub Actions je treba preveriti po pushu.

Spodnja razdelitev in iteracije so evidenca dosedanjega Expo/Express prototipa.

## Prispevki ekipe

| Področje                                | Odgovorni      | Obseg                                                            |
| --------------------------------------- | -------------- | ---------------------------------------------------------------- |
| Mobilni odjemalec in uporabniški tokovi | Blagica Videva | Expo/React Native, navigacija, zasloni in dostopnost             |
| API in podatkovna plast                 | Gjorgji Kamčev | Express API, Prisma, PostgreSQL, shema in migracije              |
| Integracija in izdaja                   | Oba člana      | Uskladitev API-ja, pregled sprememb, preverjanje in predstavitev |

Razdelitev je začetni dogovor ekipe. Pri posameznem GitHub Issue naj bo odgovorna oseba določena glede na konkretno nalogo; pregled Pull Requesta opravi še drugi član.

## Načrt in trenutno stanje

| Iteracija             | Rezultat                                                                       | Prioriteta | Stanje                                                                |
| --------------------- | ------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------------- |
| 0. Načrtovanje        | Opis, scenariji, mockupi, arhitektura, model in osnovna CI nastavitev          | P0         | Zaključeno                                                            |
| 1. Osnova             | Expo aplikacija, navigacija, Express API in konfiguracija okolij               | P0         | Implementirano                                                        |
| 2. Profili in skupine | Demo profil, iskanje in ustvarjanje skupin ter članstvo                        | P0         | Implementirano                                                        |
| 3. Vsebina in koledar | Skupinske objave, vprašanja, povezave in skupni dogodki                        | P1         | Implementirano                                                        |
| 4. Preverjanje        | API integracijski testi, TypeScript preverjanje in gradnja obeh aplikacij v CI | P1         | Nastavljeno; prvi rezultat GitHub Actions je treba preveriti po pushu |
| 5. Nadaljnji razvoj   | Avtentikacija, zasebnost, obvestila in druge razširitve                        | P2         | Še ni implementirano                                                  |

## GitHub Issues in Pull Requests

GitHub Issues so evidenca konkretnih nalog: v vsakem naj bodo opis pričakovanega rezultata, merila sprejema, odgovorna oseba in prioriteta (`P0`, `P1` ali `P2`). Uporabljajte GitHub Issues kot glavni seznam opravil; ta dokument povzema načrt in stanje, ne podvaja seznama posameznih Issues.

Nalogo začnite iz Issue na veji `feature/<kratko-ime>` ali `fix/<kratko-ime>`. Pull Request naj vsebuje `Closes #<številka>`. Pred združitvijo naj spremembo pregleda drugi član ekipe, CI pa mora uspešno zaključiti preverjanje in gradnjo.

## Preverjanje prototipa

Lokalni ukazi iz korenske mape:

```powershell
npm run lint
npm test
npm run build:api
npm run build:mobile
```

Za integracijske teste je potrebna delujoča PostgreSQL baza. GitHub Actions zažene PostgreSQL kot storitev, uporabi migracije in nato izvede teste ter gradnji.
