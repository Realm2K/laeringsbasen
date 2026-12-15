# DECISIONS – valg truffet undervejs

Hvert valg er truffet ud fra pædagogikken i opgavebeskrivelsen. Nyeste nederst.

1. **GitHub-repo**: Sessionen kunne ikke oprette et repo selv; Oliver oprettede `Realm2K/laeringsbasen` (offentligt), så GitHub Pages er gratis.
2. **Routing: HashRouter.** GitHub Pages har ingen server-side fallback; hash-ruter giver ingen 404 ved genindlæsning og virker offline med service workeren.
3. **CSS: almindelige CSS-filer + design-tokens som CSS custom properties** (`src/styles/tokens.css`). Verdens-tema skiftes med `data-world` på `<html>`. Ingen ekstra build-afhængighed, nem print-CSS.
4. **Fonte hostes lokalt via @fontsource** (Nunito til Leonora – rund og venlig; Space Grotesk + Inter til Frederik – teknisk). Bundtes af Vite, ingen CDN.
5. **Rationale tal**: `Q = {n, d}` med heltal (safe integers) og gcd-normalisering. Decimaltal er Q med nævner 10^k. Ingen floats i matematikken; floats bruges kun til at placere ting på skærmen (pixels).
6. **Decimaltal læses op ciffer for ciffer efter kommaet** ("nul komma to fem"), fordi "nul komma femogtyve" forstærker LANGT_ER_STORT.
7. **Input**: punktum tolkes som decimalkomma (0.5 = 0,5), og ",5" accepteres. Tusindtalsseparator accepteres ikke i input (børnene skriver ikke tusindtal her); i visning bruges punktum som tusindtalsseparator.
8. **"Én"**: talTilOrd(1) = "en" (tælleform), talTilOrd(100) = "hundrede". 72 = "tooghalvfjerds" (ét ord, korrekt retskrivning).
9. **Mestring**: ≥ 8 rigtige af de seneste 10 første forsøg, og de rigtige er fordelt på mindst 2 forskellige dage. Svar efter hint tæller med i stimen, men ikke som mestringsbevis.
10. **Oplåsning af baner**: En bane låses op, når forudsætningen er "på vej" (mindst 6 rigtige af de seneste 8) – ikke først ved fuld mestring, da det kræver to dage og ville bremse et barn, der er klar. Mentoren kan altid låse op/springe over.
11. **Adaptivt niveau**: 2 fejl i træk → niveau ned (min. 1) og næste opgave starter med gennemregnet eksempel. 4 rigtige i træk uden hint → niveau op.
12. **Forsøg pr. opgave**: 1. forkerte svar → misforståelses-feedback med visuelt bevis + "Prøv igen" (det forkerte valg gråes ud). 2. forkerte svar → gennemregnet forklaring, hvor beviset peger på løsningen, som barnet så selv trykker på. Kun første forsøg tæller i mestring.
13. **Runde-længde**: Leonora 8 opgaver, Frederik 10 opgaver (≈ 3–6 min). Ca. 25–30 % af opgaverne er repetition af tidligere/mestrede færdigheder (interleaving).
14. **Ledsager**: "Hop", en rund grøn frø tegnet i SVG. Frøen hopper på tallinjen, så figuren har en matematisk rolle.
15. **Auto-oplæsning**: Hver ny opgaves instruktion læses automatisk op i Leonoras verden (hun kan ikke læse, så "første gang" tolkes som første gang hver opgave vises). Frederik har oplæsning via knap, ikke automatisk.
16. **iPad og tale**: Safari kræver en brugerhandling før tale. Forsiden kræver et tryk på et profilkort, hvilket "låser op" for talen.
17. **Penge vises som "regnepenge"**: ud over rigtige mønter/sedler findes 10-øre og 1-øre, så alle hundrededele kan lægges konkret. Det står i "Om siden" og guiden.
18. **Distraktorer uden kendt misforståelse**: forkerte rækkefølger/tallinje-placeringer, der ikke matcher et kendt mønster, logges uden tag (de er stadig forkerte, men vi gætter ikke en årsag).
19. **"Tæt på" på Leonoras tallinje tæller som rigtigt** (inden for ét hop), så hun ikke straffes for unøjagtig finmotorik. Frederik får delpoint.
20. **Talbilledtekster skjules i selve opgaven** (fx "0,3 = 30/100" under hundredekvadratet, totalen under penge, længden under målebåndet), men vises i bevis og eksempler – ellers står svaret på skærmen.
21. **Test-krog**: Når `localStorage['laeringsbasen:e2e'] = '1'` (kun sat af Playwright), vises to skjulte knapper, der svarer rigtigt/forkert. Det gør e2e-runder robuste over for tilfældige opgaver uden at afsløre svaret i almindelig brug.
22. **Mentor-PIN gælder pr. fane-session** (sessionStorage), så en låst iPad ikke står åben næste dag. PIN er ikke rigtig sikkerhed – det står tydeligt i opsætningen.
23. **Spil**: Højest vinder, Gæt mit tal og Talgaden ("Hvem bor længst henne?") hos Leonora; Ram tallet, Butikken, Decimal-duel og Makkerpar hos Frederik. Modspilleren er computeren eller den voksne på samme skærm – aldrig søskende mod hinanden.
24. **GitHub Pages via Actions**: bygges med `VITE_BASE=/laeringsbasen/`; tests kører på samme workflow før udgivelse.
25. **Tegninger ligger i grid, ikke i flex-kolonner.** I en flex-kolonne udregner Safari (og i nogle tilfælde Chrome) højden på en SVG med `width: 100%` ud fra en forkert bredde, så tegningen stak ud af sin kasse (fx "Lad os tjekke det sammen" hos Leonora). Alle kasser med tegninger (`.task`, feedback, hjælp, eksempler, svarknapper, rækker) bruger derfor `display: grid; grid-template-columns: minmax(0, 1fr)`.
26. **Samme målestok side om side.** Tegninger, der skal sammenlignes (svarknapper, rækker, sorteringskort, vippen), tegnes i samme skala: ting har fast felt-størrelse, tiere og enere skaleres efter højde, og vippen bruger samme klodsstørrelse på begge sider. Ellers kan 1 æble se større ud end 5.
27. **Eget kort til iPad på højkant.** Leonoras eventyrkort har en lodret udgave (stierne går i zigzag opad), når skærmen er smallere end 4:5. Det liggende kort blev for lille og fik stop oven i hinanden.
28. **Pæne trin på tallinjer** (`niceStep`): 1, 2 eller 5 × 10^k med 5–12 trin. Etiketter, der ville ramme hinanden, lægges i flere højder, og mærker uden for udsnittet vises som pile i hjørnerne.
29. **Ental rettes automatisk**: alle opgavetekster går gennem `ental()`, så der aldrig står "1 hundrededele" eller "en tiere". En enhedstest gennemgår alle færdigheder × niveauer.
30. **Layout-tjek som test**: `#/galleri` (kun i test/udvikling) viser alle aktivitetstyper × niveauer med opgave, hjælp og bevis. `tests/layout-audit.mjs` finder tegninger, der stikker ud af deres kasse eller viewBox, overlap, afskåret tekst og vandret scroll. Det kører i Chrome via Playwright (`tests/e2e/layout.spec.ts`) og i Safari-motoren (WebKitGTK) via `scripts/webkit-*.mjs`.
31. **Spillene taler som opgaverne**: Frøen Hop siger i en taleboble, hvad man skal (Talgaden, Gæt mit tal). I "Gæt mit tal" vises det mulige interval som et grønt felt på tallinjen, så "se på den grønne del" passer med det, der står på skærmen. I "Højest vinder" ligger to kort med bagsiden op, før man trækker.
