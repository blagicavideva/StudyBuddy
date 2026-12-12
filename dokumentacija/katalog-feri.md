# Katalog FERI IPT UN

## Začetni obseg

Katalog trenutno vključuje Univerzo v Mariboru, Fakulteto za elektrotehniko, računalništvo in informatiko ter program Informatika in podatkovne tehnologije – univerzitetni program (IPT UN, koda BU80). Predmeti so na voljo iz vseh letnikov, ne glede na uporabnikov trenutni letnik. Tretji letnik je označen po smereh Informacijski sistemi (BU81) in Informacijska varnost (BU82); izbirni predmeti so označeni posebej.

Podatki so zajeti iz uradnega izvedbenega predmetnika FERI za študijsko leto 2026/2027:

- [Izvedbeni predmetniki FERI za 2026/2027](https://feri.um.si/studij/vpis-v-studijsko-leto-2026-2027/izvedbeni-predmetniki-za-studijsko-leto-2026-2027/studijski-programi-1-stopnje/)
- [IPT UN – izvedbeni predmetnik 2026/27 (PDF)](https://feri.um.si/site/assets/files/12613/un_ipt_izvedbeni_predmetnik_2026_27.pdf)

Vir, študijsko leto in datum zajema (11. 12. 2026) so shranjeni pri vsaki povezavi programa in predmeta v `program_subjects`. Oznake in zapisi sledijo predmetniku, vključno s predmeti tretjega letnika, vezanimi na smer. Izbirni mesti, ki v predmetniku nimata stalnega imena konkretnega predmeta, sta prikazani kot izbirni mesti.

## Posodabljanje

Nov predmetnik dodaj z novo Supabase migracijo: obstoječih zgodovinskih zapisov ne prepisuj. Uporabi ali ustvari kanonične zapise v `subjects`, nato dodaj povezave v `program_subjects` z novim `academic_year`, uradnim virom in datumom zajema. Pred združitvijo preveri uradne kode, imena, semestre, letnike, obveznost in smeri. Če podatka uradni vir ne določa, ga ne ugibaj.

Nove univerze in fakultete se dodajajo prek `universities` in `faculties`, programi prek `programs`; osnovna logika izbire in tutorstva uporablja te povezave in ne sme biti vezana na FERI ID-je. Posebna pravila prikaza za smeri so trenutno določena za BU80 in naj se ob dodajanju drugih programov nadomestijo z metapodatki kataloga.

Uporabnik lahko predlaga manjkajočo ustanovo, program ali predmet. Predlog se shrani v `catalog_suggestions` in zahteva uredniški pregled; ne ustvari samodejno uradnega šifranta.

## Tutorji

Tutorjeva ponudba se hrani prek `tutor_subjects.program_subject_id`, zato se navezuje na preverjeno postavko konkretnega predmetnika. Iskanje omogoča fakulteto, program, predmet, letnik in način srečanja. Prošnja za učno srečanje vsebuje predmet, predlagani termin in sporočilo. Po sprejemu nastane zasebna skupina, ki uporablja skupinski prostor StudyBuddy.

Tutorstvo na FERI je predstavljeno tudi na uradni strani [Tutorstvo FERI](https://feri.um.si/studij/tutorstvo/).

## Omejitve

Katalog trenutno pokriva le IPT UN za 2026/27. Preveri ga ob objavi naslednjega predmetnika. Sistem ne preverja statusa tutorja in ne prikazuje ocen ali javnih recenzij. Dogovarjanje o terminu poteka prek prošnje in skupinskega prostora; avtomatska rezervacija koledarja ali pošiljanje e-poštnih obvestil tutorjem ni vključeno.
