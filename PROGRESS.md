# PROGRESS

Opdateres efter hver fase. En ny session skal kunne fortsætte herfra.

## Status
- [x] Fase 0 – Plan (PLAN.md, docs/misforstaaelser.md, DECISIONS.md)
- [x] Fase 1 – Fundament (Q-tal, formatering, talord, RNG, progression, lagring m. migrering, design tokens, aktivitetsskal)
- [x] Fase 2 – Leonoras verden (eventyrkort, 7 baner, 19 aktivitetstyper, manipulativer, 3 spil, oplæsning)
- [x] Fase 3 – Frederiks decimaltal (7 missioner, 20 aktivitetstyper, zoom-tallinje, hundredekvadrat, positionstavle m. veksling, penge, målebånd, Ram tallet, Butikken, Decimal-duel)
- [x] Fase 4 – Brøker og broen (7+1 missioner, pizza/stang/tallinje, brøkvæg, dobbelt-tallinje, Makkerpar)
- [x] Fase 5 – Mentor (PIN, overblik, barnets side med styring, misforståelser, forældrebesked, Forklar-tavle, print A4 + facit, eksport/import, indstillinger, guide)
- [x] Fase 6 – QA (259 enhedstests, 60 e2e-tests på 3 skærmstørrelser inkl. axe/offline/print/eksport, screenshots i 4 størrelser gennemgået)
- [x] Fase 7 – Barneperspektiv-review ×2 (REVIEW.md) – alle fund rettet
- [x] Fase 8 – Polering (favicon, app-ikoner, PWA, Om siden, mentor-guide, tom-/fejl-/indlæsningstilstande, README)
- [x] Fase 9 – Layout-polering efter Olivers screenshot: tegninger i grid i stedet for flex (Safari-fejl), samme målestok side om side, ny vippe og makkerpar, pænere tallinjer, lodret kort til iPad på højkant, valg af modstander, spil med taleboble, entalsrettelser. Automatisk layout-tjek af galleri + alle skærme i Chrome (Playwright) og Safari-motoren (WebKitGTK).

- [x] Fase 10 – Strømlinet udseende og mere indhold: hjælp i taleboblen og svarkort, der fylder skærmen; ny base for Frederik (næste mission, status, missionskoder); Legepladsen med 4 nye iPad-spil til Leonora (Ballonerne, Krokodillen, Frøens bro, Klodsfabrikken); 5 nye opgavetyper; tastatur ved siden af tegningen; konfetti. Testet i Chrome og Safari-motoren på iPad liggende/stående og laptop.

- [x] Fase 11 – Microsofts stemme: valgfri Azure-stemme (Christel/Jeppe) med mentorens egen nøgle, lyd gemt på enheden, enhedens stemme som reserve; bedre automatisk valg af enhedsstemme; brøker læses som ord.

## Tal
- 54 aktivitetstyper + 11 spil (7 hos Leonora, 4 hos Frederik), 22 færdigheder, 35+ misforståelser.
- Enhedstests: alle færdigheder × aktiviteter × niveauer × 1000 seeds + facit-tjek af de nye opgavetyper (287 tests). E2E: 90 tests på 3 skærmstørrelser inkl. layout-tjek og gennemspilning af de nye spil.

## Kendte begrænsninger
- Oplæsning afhænger af enhedens danske stemme (iPad: Indstillinger → Tilgængelighed → Oplæst indhold → Stemmer → Dansk). Uden stemme vises en note til mentoren.
- Data ligger kun i én browser; flyt med eksport/import.
- PIN er en børnelås, ikke sikkerhed.

## Sådan fortsætter du
- `npm ci`, `npm test` (Vitest), `npm run e2e` (Playwright; i en sandkasse uden browser-download: `PW_CHROME=/usr/bin/google-chrome`), `npm run screens`.
- Safari-motoren: se "Layout-tjek" i README.md (`scripts/webkit-audit.mjs`, `scripts/webkit-screens.mjs`).
- Arkitektur og "Tilføj en færdighed": se README.md.
