# Læringsbasen

En interaktiv øveside i matematik til to søskende – lavet til at blive brugt sammen med en mentor/lektiehjælper.

- **Hvem er størst?** (ca. 0.–2. klasse): talforståelse og sammenligning 0–100 med konkrete figurer, tierrammer, klodstårne, tallinje, tiere og enere og vippen. Alt læses op, og alt styres med billeder og store knapper.
- **Brøk- og decimalbasen** (ca. 4.–5. klasse): decimaltal (tiendedele, hundrededele, pladsværdi, sammenligning, tallinje med zoom, plus/minus, afrunding), brøker og broen mellem brøk og decimaltal.
- **Mentor-tilstand** (PIN): overblik pr. barn, typiske misforståelser i almindeligt sprog, styring af baner, Forklar-tavle med alle figurer i fuld skærm, A4-opgaveark med facit, sikkerhedskopi.

Siden er statisk, virker offline (PWA), har ingen sporing og gemmer kun data i browseren på enheden.

**Live:** https://realm2k.github.io/laeringsbasen/

## Kør lokalt

Kræver Node 22.

```bash
npm ci
npm run dev          # udviklingsserver på http://localhost:5173
npm test             # enhedstests (matematik, talord, generatorer × 1000 seeds, lagring, printark)
npm run build        # produktion i dist/
npm run e2e          # Playwright: iPad liggende/stående og laptop, inkl. axe og offline
npm run screens      # screenshots af alle skærme i screenshots/out/
```

Første gang skal Playwright have en browser: `npx playwright install chromium`. Har du allerede Chrome, kan du i stedet sætte `PW_CHROME=/sti/til/chrome`.

### Layout-tjek (Chrome og Safari-motoren)

`npm run e2e` kører også `tests/e2e/layout.spec.ts`, som åbner galleriet (`#/galleri`, kun når test-krogen er slået til) med alle aktivitetstyper × niveauer og alle hovedskærme, og fejler, hvis en tegning stikker ud af sin kasse, ting overlapper, tekst bliver skåret af, eller siden kan scrolles vandret.

Safari kan ikke hentes til Playwright i alle miljøer. På Linux kan Safari-motoren (WebKitGTK) bruges direkte:

```bash
sudo apt-get install -y webkit2gtk-driver xvfb
Xvfb :99 & DISPLAY=:99 WebKitWebDriver --port=4444 &
npm run build && npx vite preview --port 4318 &
node scripts/webkit-audit.mjs 1024 768      # galleriet i begge verdener
node scripts/webkit-screens.mjs 768 1024    # alle skærme, gemmer screenshots i /tmp/wk-shots
```

## Udgiv

Hvert push til `main` kører `.github/workflows/deploy.yml`: typetjek → enhedstests → build → e2e → bygger med `VITE_BASE=/laeringsbasen/` → udgiver til GitHub Pages.

Første gang: GitHub → repoets **Settings → Pages → Build and deployment → Source: GitHub Actions**. Udgiver du under et andet navn, så ret `VITE_BASE` i scriptet `build:pages` i `package.json`.

## Sådan bruger mentoren siden

1. Første opstart: vælg en 4-cifret PIN og opret det første barn (navn, avatar og verden).
2. Barnet trykker på sit billede på forsiden. Leonoras verden er et eventyrkort med 7 baner og et telt, der åbner Legepladsen med 7 spil; Frederiks er en base med missioner i tre moduler og en arena.
3. En runde er 8–10 opgaver (3–6 min.) og slutter med stjerner og "Det lærte du i dag". Forkerte svar giver aldrig "Forkert", men en visuel forklaring og et nyt forsøg. Pæren giver hjælp i tre trin.
4. **Mentor** (låse-knappen på forsiden): overblik, barnets side (status, niveau, "Dagens fokus", lås op / spring over, misforståelser med råd, besked til forældre), Forklar-tavle, Print og Data.
5. Tag en sikkerhedskopi under **Data og indstillinger** en gang imellem.

Der er også en guide inde i mentor-tilstanden og en side for forældre ("Om siden").

## Microsofts stemme (valgfri)

Standard er enhedens egen danske stemme. Lyder den dårligt, kan mentoren under **Mentor → Data og indstillinger → Lyd og oplæsning** vælge Microsofts neurale stemme (Christel eller Jeppe):

1. Opret en gratis Azure-konto på portal.azure.com.
2. Opret en **Speech**-ressource (Azure AI Speech) med prisniveauet **Free F0** (0,5 mio. tegn om måneden) i et europæisk område, fx North Europe.
3. Kopiér **Nøgle 1** og området fra **Nøgler og slutpunkt**, indsæt dem i indstillingerne, og tryk **Prøv stemmen**. Gør det på hver enhed.

Kun oplæsningsteksten sendes til Microsoft (ingen navne, svar eller resultater). Nøglen ligger kun på enheden og kommer ikke med i sikkerhedskopien. Se DECISIONS.md #41.

## Arkitektur

```
src/
  core/         rationale tal (Q), dansk formatering, talord, RNG, misforståelseskatalog
  generators/   rene, seedede opgavegeneratorer (leonora.ts, decimal.ts, broek.ts) + registry.ts
  skills/       færdighedsgrafen (baner/missioner, forudsætninger, aktiviteter, spil)
  engine/       progression (mestring, oplåsning, rundesammensætning), mentor-tekster, printark
  storage/      versioneret localStorage-skema med migreringer, actions
  components/   manipulativer (manip/leo.tsx, manip/fred.tsx), ikoner, figurer
  activities/   aktivitetsskallen (TaskPlayer) og svartyperne (valg, rækkefølge, tallinje, taltastatur, farv, byg, par)
  games/        spillene
  screens/      sider, inkl. mentor/
  styles/       design tokens, base, app, manipulativer, print
```

Ingen tal regnes med kommatal: al matematik bruger `Q` (brøk med heltal), og alt vises gennem én formateringsfunktion (`formatQ`). Kommatal bruges kun til pixels.

## Tilføj en ny færdighed

1. **Generator:** skriv en funktion `(p: GenParams) => Task` i den passende fil i `src/generators/`. Brug `createRng(p.seed)`, lav præcis ét rigtigt svar, og tag hvert forkert svar med en misforståelses-ID (`misconception`). Giv `proof`, `explanation` og `hints` (spørgsmål, tegning, gennemregnet eksempel med *andre* tal).
2. **Registrér** aktiviteten i `src/generators/registry.ts` med et id og en titel.
3. **Færdighed:** tilføj (eller udvid) en `Skill` i `src/skills/index.ts`: id, verden, titler, forudsætninger, aktiviteter (evt. `minLevel`), `maxLevel` og sætningen til "Det lærte du i dag".
4. **Ny misforståelse?** Tilføj den i `src/core/misconceptions.ts` *og* i tabellen i `docs/misforstaaelser.md` (en test tjekker, at de stemmer overens).
5. Kør `npm test` – generator-testen kører automatisk alle færdigheder × aktiviteter × niveauer × 1000 seeds og tjekker bl.a. præcis ét rigtigt svar, ingen dubletter, taggede distraktorer og variation.
6. Er der brug for en ny figur, så læg den i `src/components/manip/` og tilføj en `Visual`-type i `generators/types.ts` og `manip/Visual.tsx`.

## Dokumenter

- `PLAN.md` – sitemap, færdighedsgraf og byggerækkefølge
- `DECISIONS.md` – valg truffet undervejs
- `docs/misforstaaelser.md` – misforståelser, eksempler, feedback og råd til mentoren
- `PROGRESS.md` – status
- `REVIEW.md` – gennemgang fra børnenes perspektiv
