# Iskanje učnega partnerja

Na strani **Učni partnerji** uporabnik objavi predmet, temo, prihodnji termin, način srečanja in način učenja. Predmet mora imeti dodan v profilu. Za vsak odprt termin lahko prikaže ujemanja.

Ujemanje zahteva isti predmet, prekrivanje terminov in združljiv način srečanja. Ocena vsebuje 50 točk za predmet, do 30 za časovno prekrivanje ter do 10 za način srečanja in do 10 za način učenja. Rezultati prikazujejo ime, temo in termin objavljenega zahtevka.

Pošiljatelj pošlje povabilo, prejemnik ga sprejme ali zavrne na isti strani. Sprejem ustvari zasebno skupino z obema članoma in dogodek v času prekrivanja. Urejanje ali zapiranje zahtevka prekliče čakajoča povabila. Ponovno pošiljanje istega povabila je preprečeno.

Pravila dostopa in preverjanje terminov se izvajajo v Supabase. Neposreden dostop do zahtevkov je omejen na lastnika, do povabil pa na pošiljatelja in prejemnika.

Za lokalni zagon uporabite `npm run migrate:web` in `npm run dev:web` ob zagnanem lokalnem Supabase. Brskalniški preizkus je v `apps/web/tests/e2e/partners.spec.ts`.
