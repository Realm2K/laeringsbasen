# PLAN – Læringsbasen

Statisk PWA (Vite + React + TypeScript strict) med to verdener og en mentor-tilstand.
Alt data ligger lokalt på enheden. Ingen backend, ingen eksterne kald.

## 1. Sitemap (HashRouter – virker på GitHub Pages uden 404-tricks)

```
#/                         Forside: "Hvem skal lære i dag?" (profilkort med avatar) + mentor-knap (lås)
#/opsaet                   Første opstart: vælg mentor-PIN, opret første profil
#/b/:profilId              Barnets hjem: Leonora-verden = eventyrkort, Frederik-verden = basen
#/b/:profilId/runde/:skill Øvelsesrunde (3–6 min) for en færdighed (blandet med repetition)
#/b/:profilId/spil/:spilId Spil
#/b/:profilId/slut         "Det lærte du i dag" (stjerner, opsummering)
#/mentor                   PIN-lås → mentor-overblik (alle børn, men hvert barn for sig)
#/mentor/barn/:profilId    Overblik pr. barn: mestring, misforståelser, tid, styring, dagens fokus
#/mentor/profiler          Opret/omdøb/slet profiler
#/mentor/tavle             Forklar-tilstand: alle manipulativer, fuldskærm
#/mentor/print             Opgaveark-generator (A4, facit på separat side)
#/mentor/data              Eksport/import (JSON), sessionslog med kopiérbar forældretekst
#/mentor/guide             Kort mentor-guide
#/om                       "Om siden" til forældre
```

Profiler har et felt `verden: "smaa-tal" | "brok-decimal"` – navne er aldrig hardkodet.

## 2. Skill-graf

### Verden 1 – "Hvem er størst?" (Leonora, 1. kl.)

```
L1 Hvem har flest? 0–5 ──► L2 Hvem har flest? 0–10 ──► L3 Talsti og trappe ──► L4 Tallinjen 0–20
                                                                                  │
                                                       L5 Tal 11–20 (tier+enere) ◄┘
                                                              │
                                                       L6 Tieren først! (op til 100)
                                                              │
                                                       L7 Tegnene < > =
Spil: Højest vinder (efter L3), Gæt mit tal (efter L4), Hvem bor længst henne? (efter L4)
```

| Skill | Aktiviteter | CPA-fading (niveau 1 → 3) |
|---|---|---|
| L1 | tryk-flest/færrest (ting), pardans-parring (træk/tryk streger) | ting i rod → ting på række → prikker |
| L2 | tierramme-sammenlign, fyld-tierrammen, prikmønstre | tierramme → prikmønster → kun tal + "Vis mig" |
| L3 | find-tårnet, højeste/laveste tårn, tårne-i-rækkefølge | tårne med tal → tårne uden tal → tal |
| L4 | tallinje-hvem-størst, placér-på-tallinjen, ét mere/mindre | 0–10 med frø → 0–20 → kun tal |
| L5 | byg-tallet (1 tier + enere), hvilket tal viser klodserne, sammenlign 11–20 | klodser → billede → tal |
| L6 | sammenlign tocifrede, byg og sammenlign, tallet-vender (spejl), rækkefølge 3–5 kort, ti mere/mindre | klodser → tal med farvede cifre → sorte cifre |
| L7 | vælg tegnet (< > =) med vippe | vippe tipper → vippe skjult (Vis mig) → kun tegn |

### Verden 2 – "Brøk- og decimalbasen" (Frederik, 4. kl.)

```
D1 Tiendedele ─► D2 Hundrededele ─► D3 Pladsværdi m. komma ─► D4 Sammenlign decimaltal ─► D5 Ordne & tallinje
                                                     │                                       │
                                                     └──────────► D6 Plus/minus (butikken) ◄─┘
                                                                         │
                                                              D7 Afrunding & overslag (udfordring)
B1 Lige store dele ─► B2 Tæller/nævner ─► B3 Sammenlign brøker ─► B4 Lige store brøker ─► B5 Tallinje & blandede tal
                              │                                                                 │
                              └─► B6 Brøk af et antal                       B7 Plus/minus samme nævner
Bro: BR1 Brøk ⇄ decimal  (kræver D2 + B4)
Spil: Ram tallet (D4), Butikken (D6), Decimal-duel (D3), Makkerpar (BR1)
```

## 3. Komponenter (genbrugelige, SVG)

Leonora: Pardans, Klodstårne, Tierramme, Tiere-og-enere (byg), Hoppende tallinje, Vippe, Tallet-vender-spejl, Ting-grupper, Ledsager ("Hop" – en rund frø), Talkort.
Frederik: Zoom-tallinje, Hundredekvadrat, Positionstavle m. veksling, Penge (mønter/sedler + kurv), Målebånd, Dobbelt-tallinje, Brøkvæg, Brøkfigurer (pizza, chokoladebar, tallinje), Grupper (brøk af antal), Komma-opstilling (bevis).

## 4. Aktivitetsskaller

`choice` (tryk på svar, evt. med billede pr. svar), `order` (tryk i rækkefølge), `numberline` (placér markør), `input` (tal-tastatur, accepterer 0,5 / 0.5 / ,5), `shade` (farv felter i stang/kvadrat/tierramme), `build` (tiere og enere / positionstavle), `pairing` (træk/tryk streger). Spil har egne komponenter. Alle bruger samme feedback-, hint- og logningsflow.

## 5. Aktivitetstyper (mål ≥ 25) – se `src/activities/registry.ts`

Leonora (15): tryk-flest, tryk-færrest, pardans-parring, tierramme-sammenlign, fyld-tierrammen, find-tårnet, tårne-rækkefølge, tallinje-størst, placér-på-tallinjen, ét-mere-mindre, byg-tallet, hvilket-tal, tallet-vender, rækkefølge-kort, vælg-tegnet + spil: Højest vinder, Gæt mit tal, Hvem bor længst henne.
Frederik (≥ 20): farv-decimaltal, aflæs-decimaltal, meter-dm-cm, penge-øre, byg-i-positionstavlen, 0,1-mere, cifferets-værdi, størst/mindst (2–4), tegn-decimal, ordne-decimaltal, placér-decimal, midt-imellem, tættest-på-1, plus-minus, afrunding, oversæt-repræsentation, find-fejlen, fair-deling, hvor-stor-en-del, sammenlign-brøker, lige-store-brøker, brøk-på-tallinje, blandede-tal, brøk-af-antal, brøk-plus-minus, brøk-decimal-bro + spil: Ram tallet, Butikken, Decimal-duel, Makkerpar.

## 6. Byggerækkefølge

0. Plan, misforståelser, PROGRESS/DECISIONS.
1. Fundament: Vite/TS strict, tokens, routing, lagring m. migrering, profiler, PIN, oplæsning, Q (rationale tal), dansk formatering, talTilOrd, seeded RNG, progressionsmotor, Vitest + Playwright, GitHub Actions → Pages, PWA.
2. Leonora: manipulativer → generatorer (m. tests) → skaller → kort → spil.
3. Frederik decimaltal: zoom-tallinje, hundredekvadrat, positionstavle, penge, målebånd → generatorer → spil.
4. Brøker + bro: brøkvæg, figurer, dobbelt-tallinje → generatorer → Makkerpar.
5. Mentor: overblik, styring, tavle, print, eksport/import, sessionslog.
6. QA: alle tests, screenshots iPad/bærbar, gennemgang og rettelser.
7. Barneperspektiv-review ×2 → REVIEW.md.
8. Polering: overgange, tomme tilstande, fejl, ikoner, Om-side, mentor-guide.
