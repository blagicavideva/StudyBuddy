# Pomodoro in statistika učenja

Stran `/sl/pomodoro` oziroma `/en/pomodoro` je dostopna prijavljenemu uporabniku
iz glavne navigacije. Expo Go ovoj prikazuje isto stran; posebna mobilna
implementacija ni potrebna.

## Uporaba

1. V profilu izberi predmete, nato v Pomodoru izberi predmet za učenje.
2. Začni 25-minutni učni cikel. Premor ustavi odštevanje; Nadaljuj ga nadaljuje.
3. Po zaključku sam začneš 5-minutni odmor. Po vsakem četrtem zaključenem
   učnem ciklu je na vrsti 15-minutni odmor. Odmor lahko preskočiš.
4. Ponastavitev shrani že opravljeni čas (vsaj eno sekundo) kot prekinjeno sejo.
   Takšna seja ne poveča števila zaključenih ciklov.
5. Ko časovnik miruje, lahko spremeniš trajanja, časovni pas in zvok.
   Nastavitve se zasebno shranijo v uporabniški račun.

Časovnik uporablja rok zaključka, ne števila sproženih intervalov JavaScript.
Po preklopu zavihka ali ponovnem odprtju strani se čas zato pravilno obnovi.
Obnovitev aktivnega časovnika velja za isti brskalnik oziroma WebView in račun;
aktivni časovnik se med napravami ne prenaša. Shranjene seje in nastavitve so
v uporabniškem računu.

Lokalni pomnilnik hrani stanje časovnika in še neposlane seje po uporabniškem
ID-ju. Ob napaki povezave ostanejo v čakalni vrsti in se pošljejo pozneje.
Enolični ID seje preprečuje podvojeno shranjevanje. Brisanje podatkov brskalnika
odstrani tudi še neposlane seje. Po zaključku se naslednja faza ne začne sama,
zato zaprt zavihek ne ustvarja zaporednih namišljenih učnih ciklov.

Vizualno obvestilo je del strani. Kratek zvok se predvaja le po uporabniški
omogočitvi in če brskalnik to dovoljuje. To ni sistemski alarm: zaprta ali
uspavana aplikacija ne zagotavlja zvoka v ozadju.

## Statistika in zasebnost

- Danes, zadnjih sedem dni, skupni čas in število zaključenih učnih ciklov.
- Dnevni stolpci, čas po predmetih in zadnjih deset sej v sedemdnevnem obdobju.
- Odmori niso vključeni v učni čas. Premori so izključeni iz aktivnih intervalov.
- Prehodi čez lokalno polnoč se razdelijo med dneva; upoštevajo se časovni pas
  in spremembe poletnega časa.
- RLS omogoča branje samo lastnih sej in nastavitev. Seje zapisuje izključno
  funkcija `save_pomodoro_session`, ki preveri aktivne intervale in identiteto.
  Uporabniški ID iz obrazca ne določa lastnika zapisa.

## Lokalna priprava in preverjanje

Nova migracija je `supabase/migrations/20261226000100_pomodoro.sql`.
Zagon ne potrebuje demo seeda ali novih zunanjih storitev.

```powershell
npm run migrate:web
npm run types:web
npm run lint -w @studybuddy/web
npm run test:web
```

Z lokalnim Supabase so dodatno na voljo RLS in Playwright testi. Če lokalna
`.env.local` uporablja Wi-Fi IP, za samostojni RLS preizkus nastavi:

```powershell
$env:POMODORO_TEST_SUPABASE_URL='http://127.0.0.1:54321'
node scripts/verify-pomodoro-rls.mjs
```

`npm run test:rls` vključuje tudi Pomodoro; CI uporablja lokalni loopback naslov.
Brskalniški test `tests/e2e/pomodoro.spec.ts` čas pospeši s Playwright Clock in
preveri obnovitev, premor, nadaljevanje, odmore, delno sejo in statistiko.
