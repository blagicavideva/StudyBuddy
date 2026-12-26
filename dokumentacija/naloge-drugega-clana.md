# Naloge za drugega člana ekipe

Pomodoro (9) je zdaj implementiran v `features/pomodoro`; spodnja merila ostanejo njegova specifikacija.
Drugemu članu ostajajo naloge 10, 11 in 13. Njihovi zasloni, tabele in poslovna logika še niso implementirani.
Razširitve 18, 20 in 21 so ločen poznejši obseg; tutorstvo (19) je že pripravljeno za katalog FERI.

## Skupni dogovor

- Nova aplikacija: `apps/web`, Next.js App Router, TypeScript, Supabase.
- Funkcionalnosti dodajaj v `apps/web/src/features/<ime>`; poti so pod `src/app/[locale]/(protected)`.
- Vsa besedila, napake, oznake grafov in dostopnostne oznake dodaj v oba slovarja `messages/sl.json` in `messages/en.json`.
- Strežniški Supabase odjemalec: `src/lib/supabase/server.ts`. Sejo preveri z `auth.getUser()` oziroma `features/auth/require-user.ts`. Uporabnika ne določi iz poslanega `user_id`.
- Uporabniški ID je UUID `profiles.id`, ki se ujema s Supabase `auth.users.id`. Predmeti so v `subjects`. Pri času uporabljaj `timestamptz`.
- Članstva so v `group_members`; v pravilih RLS sta na voljo `private.is_group_member(group_id)` in `private.is_group_admin(group_id)`. Imena drugih članov preberi prek funkcije `group_member_cards`, saj tabela `profiles` neposredno vrača samo lastni profil.
- Za svojo shemo dodaj novo migracijo v korenski `supabase/migrations`. Že uporabljenih migracij ne spreminjaj. Tabele morajo imeti RLS in indekse za uporabnika/skupino ter čas.
- Nove povezave v navigacijo dodaj, ko funkcionalnost dejansko deluje.
- Vsaka naloga vključuje UI, poslovno logiko, RLS in teste. Poleg pravilnega toka preveri tudi zavrnitev dostopa drugega uporabnika.
- Odpri svoj Issue in vejo; Pull Request naj vsebuje `Closes #<številka>`. Pregleda ga drugi član.

## 9 — Pomodoro in statistika

Predlagana mapa: `features/pomodoro`.

Tabela `pomodoro_sessions`: `id`, `user_id`, `subject_id`, `kind` (`focus`, `short_break`, `long_break`), `started_at`, `finished_at`, `duration_seconds`, `completed`. Nastavitve časovnika hrani pri uporabniku oziroma v ločeni zasebni tabeli.

Merila sprejema:

- Privzeto 25 minut dela, 5 minut odmora in 15-minutni dolg odmor po štirih zaključenih delovnih ciklih; intervali so nastavljivi.
- Začetek, premor, nadaljevanje in ponastavitev delujejo; čas ne odstopa zaradi neaktivnega zavihka.
- Uporabnik izbere predmet. Zaključek sproži vizualno obvestilo in, če je dovoljeno, zvok.
- Seje se shranijo največ enkrat. Statistika po dnevih in predmetih upošteva dejanski čas učenja ter uporabnikov časovni pas.
- RLS dovoli branje in zapis samo lastniku. Test zajame prehod ciklov, ponastavitev in zasebnost.

## 10 — Iskanje partnerja za učenje

Predlagana mapa: `features/study-partners`.

Tabeli `study_requests` in `study_invitations`. Zahteva vsebuje uporabnika, predmet, temo, začetek/konec termina, način srečanja in način učenja. Povabilo vsebuje pošiljatelja, prejemnika, zahtevo, status in čas.

Merila sprejema:

- Uporabnik ustvari, uredi in zapre svojo zahtevo.
- Predlogi upoštevajo isti predmet, prekrivanje terminov in način učenja; točkovanje je dokumentirano in deterministično.
- Predlog ne vključuje istega uporabnika ali zaprtih zahtev. Podatki prihajajo samo iz uporabnikovih izrecno objavljenih zahtev.
- Povabilo je mogoče poslati, sprejeti in zavrniti. Sprejem lahko vodi v obstoječo skupino ali dogovor o skupnem učenju.
- Drugi uporabniki ne morejo spreminjati tuje zahteve ali povabila. Seznam ne razkriva e-pošt ali zasebnih profilnih podatkov.
- Test pokrije točkovanje, neprekrivajoče termine, ponovljeno povabilo in dostop do tujega zapisa.

## 11 — Ankete v skupini

Predlagana mapa: `features/polls`.

Tabele `polls`, `poll_options`, `poll_votes`: skupina, avtor, vprašanje, vrsta ankete, enojna/večkratna izbira, rok ter možnosti in glasovi. Za anketo o terminih ima možnost strukturiran začetek/konec in kraj.

Merila sprejema:

- Član ustvari anketo z vsaj dvema možnostma in rokom.
- Pri enojni izbiri je dovoljen en glas uporabnika; večkratna izbira ne dopušča podvojenega glasu za isto možnost.
- Po poteku roka glasovanje ni mogoče, tudi ob neposrednem klicu API-ja.
- Realtime rezultati so vidni samo članom skupine.
- Zmagovalni termin lahko pooblaščeni član pretvori v skupni dogodek. Ponovni klik ne ustvari podvojenega dogodka; pri izenačenju mora izbrati možnost.
- Test pokrije enojno/večkratno glasovanje, rok, tujega uporabnika in enkratno ustvarjanje dogodka.

## 13 — Vprašanja in odgovori

Predlagana mapa: `features/questions`.

Tabele `questions`, `answers`, `question_votes`, `answer_votes`, `tags`, `question_tags`. Vprašanje je vezano na skupino in predmet. Odgovor pripada vprašanju. Sprejeti odgovor mora pripadati istemu vprašanju.

Merila sprejema:

- Člani objavijo vprašanje, odgovorijo ter iščejo po naslovu, vsebini in oznakah.
- Avtor ureja/briše svoje vsebine; skupinski administrator upravlja vsebino skladno z dogovorjenimi pravili.
- Avtor vprašanja označi en sprejeti odgovor in ga lahko spremeni ali odstrani.
- Glasovi se ne podvajajo; uporabnik lahko svoj glas spremeni oziroma odstrani.
- RLS omeji vprašanja, odgovore in glasove na člane iste skupine. ID tujega odgovora ne omogoča označitve sprejetega odgovora.
- Test zajame sprejeti odgovor, glasovanje, iskanje in zavrnjen dostop nečlana.

## Oddaja posamezne naloge

V Pull Requestu navedi migracijo, pot do zaslona, testne ukaze in kratek postopek ročnega preizkusa. Zagon naj sledi korenskemu README. Po vsaki migraciji uporabi `npm run migrate:web` in `npm run types:web`, nato preveri tipe, teste in gradnjo. Skupni koledar, obvestila in Pomodoro so že pripravljeni; odvisne dele anket poveži z obstoječimi funkcijami.
