# Projektni načrt

## Posodobljen načrt spletne aplikacije

Nova potrjena implementacija je spletna aplikacija Next.js + Supabase v `apps/web`, s slovenščino in angleščino. Razvoj je razdeljen na fazo 1 (računi in profil), fazo 2 (skupine in gradiva), fazo 3 (komunikacija, koledar in obvestila) in fazo 3b (skupinska opravila ter razširjene nastavitve učenja). Faza se zaključi po zagonu in preverjanju aplikacije.

Fazi 3 in 3b sta implementirani: spletne skupine vključujejo skupne dogodke, klepet, obvestila in opravila. Obvestila se prikažejo na domači strani in ob obisku označijo kot prebrana; Web Push in e-pošta sta prihodnji razširitvi, klepet pa sporočila osveži ob ponovnem nalaganju. Dodana sta tudi katalog FERI IPT UN in tutorski tok s profili, prošnjami ter zasebnimi učnimi skupinami. Katalog trenutno zajema uradni predmetnik za 2026/27. Po dogovoru drugi član implementira funkcionalnosti 9, 10, 11 in 13: Pomodoro, iskanje partnerja, ankete ter vprašanja in odgovore. Podrobnosti so v [predaji nalog](naloge-drugega-clana.md). Funkcionalnosti 18, 20 in 21 ostajajo poznejše razširitve. Aktualno stanje je v korenskem README.

Preostanek dokumenta opisuje začetno zasnovo in scenarije, iz katerih je nastal dosedanji Expo prototip.

## Namen

StudyBuddy je mobilna aplikacija za organizacijo skupinskega učenja. Namenjena je študentom, ki želijo najti sošolce pri posameznem predmetu, sodelovati pri študijskih vsebinah in imeti pregled nad roki. Problem, ki ga naslavlja, je razpršenost informacij med e-pošto, sporočilnimi aplikacijami in spletnimi učilnicami.

## Uporabniki in vrednost

Glavna ciljna skupina so študenti. Študent ustvari profil z univerzo, fakulteto, programom, neobveznim letnikom in predmeti, nato ustvari zasebno skupino za predmet ali se ji pridruži s povabilno kodo. Član skupine spremlja gradiva, klepet, dogodke in opravila. Tutor lahko v profilu objavi predmete iz kataloga, opiše pomoč in prejema prošnje za učno srečanje.

## Glavne funkcionalnosti prvega obsega

1. **Račun in profil:** registracija, prijava ter urejanje osnovnih podatkov in predmetov.
2. **Študijske skupine:** zasebno ustvarjanje skupine po predmetu, pregled skupin, katerih član je uporabnik, ter pridružitev izključno prek veljavne povabilne kode.
3. **Skupinska vsebina:** objave, vprašanja, odgovori, gradiva in povezave, vezane na skupino oziroma predmet.
4. **Koledar:** skupni roki in termini učenja z datumom, uro, opisom, lokacijo in opomnikom.
5. **Obvestila:** opozorila o prihajajočih dogodkih ter novih objavah in gradivih.

Pomodoro, osebni zapiski, shranjena gradiva, ankete, seznam opravil, iskanje partnerja, zasebna sporočila in tutorji so kandidati za naslednje iteracije. Razvrstitev se lahko spremeni po povratnih informacijah in oceni časa.

## Ključni uporabniški scenariji

UML diagram glavnih primerov uporabe je na voljo v urejevalni datoteki [diagram-primerov-uporabe.drawio](diagram-primerov-uporabe.drawio).

- **Prvi obisk:** študent se registrira, izpolni profil in izbere predmete.
- **Vključitev v skupino:** študent ustvari skupino za predmet ali prejme kodo od člana; brez kode skupine ne more odkriti ali odpreti.
- **Skupno delo:** član deli gradivo ali vprašanje; drugi člani ga najdejo v zavihku skupine.
- **Dogovor o učenju:** član predlaga skupni termin z uro in lokacijo; skupina ga vidi v koledarju.
- **Spremljanje obveznosti:** študent odpre koledar ali domači zaslon in preveri prihajajoče roke.

```mermaid
flowchart TD
  A[Registracija in profil] --> B[Izbira predmetov]
  B --> C{Ima povabilno kodo?}
  C -- Da --> D[Pridruži se s kodo]
  C -- Ne --> E[Ustvari zasebno skupino ali počakaj na kodo]
  D --> F[Skupinski prostor]
  E --> F
  F --> G[Objave in gradiva]
  F --> H[Vprašanja in odgovori]
  F --> I[Skupni koledar]
  I --> J[Obvestila in opomniki]
```

## Omejitve in predpostavke

Načrtovana sta mobilni vmesnik in klikabilna spletna maketa. Datoteki HTML v mapi `prototip` uporabljata vzorčne podatke in simulirane interakcije; implementirana Expo aplikacija pa skupine, profile, objave in dogodke bere ter zapisuje prek REST API-ja v PostgreSQL. Produkcijska avtentikacija, zasebna sporočila, obvestila in hramba datotek še niso implementirani.

## Stanje delujočega prototipa

Implementiran je Expo odjemalec z navigacijo med domačim zaslonom, skupinami, koledarjem in profilom. API in PostgreSQL shranjujejo skupine, članstva, objave, dogodke in profil demo uporabnika. Funkcije Pomodoro, zasebnih sporočil, tutorjev in obvestil ostajajo zunaj trenutnega obsega. Demo API ne vključuje avtentikacije, zato je namenjen le razvoju in predstavitvi.
