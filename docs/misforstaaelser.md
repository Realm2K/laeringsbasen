# Misforståelser – katalog

Hver opgavegenerator laver distraktorer, der afslører en bestemt misforståelse. Et forkert svar logges med ID'et, og mentor-overblikket viser de hyppigste i et enkelt sprog. Kataloget i koden ligger i `src/core/misconceptions.ts` og er kilden til teksten nedenfor (testene tjekker, at de to stemmer overens på ID'er).

Feedbacken siger aldrig "Forkert". Den åbner med "Lad os tjekke det sammen" (Leonora, læst højt) eller "Lad os tjekke det" (Frederik) og viser et visuelt bevis.

## Leonora (små tal)

| ID | Misforståelse | Eksempel | Feedback på siden | Råd til mentoren |
|---|---|---|---|---|
| CIFFERVENDING | Bytter tiere og enere | vælger 27, når der siges 72 | Spejlet viser 72 og 27 som klodser side om side: "Se, 72 har 7 blå tierstænger. 27 har kun 2. Tieren først!" | Byg begge tal med klodser. Sig "syv tiere" før "tooghalvfjerds". |
| ENER_FØRST | Sammenligner enerne før tierne | siger 29 > 41 | Klodserne vises med tierne fremhævet: "Tieren først! 4 tiere er mere end 2 tiere. Enerne betyder ikke noget her." | Dæk enerne til med en finger og sammenlign kun tierne. |
| STØRST_SYMBOL | Forveksler < og > | skriver 5 < 3 | Vippen tipper mod det tunge tal: "Den åbne side vender mod det største tal." | Lad hende lægge klodser på en rigtig vægt/hænder som vippe. |
| STORE_TING | Tror den gruppe, der fylder mest (store eller spredte ting), har flest | vælger 4 store æbler frem for 6 små | Pardansen parrer tingene én for én: "Se, der er nogle uden makker her. Det er dem, der har flest." | Lav to rækker med forskellig afstand og tæl/par sammen. |
| FÆRREST_FLEST | Vælger den største, når der spørges om den mindste (eller omvendt) | trykker på 8, når der spørges "hvem har færrest" | Spørgsmålet læses igen, og pardansen viser begge: "Vi skulle finde den, der har færrest." | Øv ordene "flest/færrest", "størst/mindst" med konkrete ting. |
| TALLINJE_RETNING | Tror at tal længere til venstre er større, eller at placering ikke betyder noget | placerer 8 før 3 | Frøen hopper fra 0: "Jo flere hop, jo længere til højre – og jo større." | Gå tallinjen på gulvet med skridt. |
| ET_FOR_MEGET | Tæller ét for meget/lidt (fx starter tællingen på 1 i stedet for næste tal) | 1 mere end 6 = 8 | Frøen hopper ét hop, og tallet læses op. | Tæl videre fra tallet ("6 … 7"). |
| TI_SOM_ÉN | Lægger 1 til i stedet for 10 (blander tiere og enere) ved "ti mere" | 10 mere end 34 = 35 | En blå tierstang lægges til: "Ti mere – én tierstang mere." | Brug tierstænger: læg én ny stang. |

## Frederik (decimaltal)

| ID | Misforståelse | Eksempel | Feedback på siden | Råd til mentoren |
|---|---|---|---|---|
| LANGT_ER_STORT | Flere cifre = større ("hele tal-tænkning") | 0,25 > 0,5 eller 0,12 > 0,9 | Komma under komma, fyld nul på (0,50 og 0,25), sammenlign tiendedelene. Zoom-tallinjen viser begge tal, og hundredekvadraterne viser 50 vs. 25 felter. | Vælger tit det tal med flest cifre – arbejd med zoom-tallinjen og hundredekvadratet. |
| KORT_ER_STORT | Tror færre cifre = større, fordi tiendedele er større end hundrededele | 0,4 > 0,45 | "0,4 = 0,40. Og 0,45 er 5 hundrededele mere." Zoom ind mellem 0,4 og 0,5. | Fyld nuller på, så tallene har lige mange decimaler. |
| TO_HELE_TAL | Ser 3,12 som "3" og "12" hver for sig | 3,9 + 0,2 = 3,11 | Positionstavlen viser veksling: 9 tiendedele + 2 tiendedele = 11 tiendedele = 1 hel og 1 tiendedel. | Brug penge: 3,90 kr + 0,20 kr. |
| HØJREJUSTERET | Stiller cifre op fra højre i stedet for ved kommaet | 1,15 + 0,5 = 1,20 | Opstillingen flytter tallene, så kommaerne står under hinanden. | Tegn en lodret kommastreg først, og skriv tallene ind omkring den. |
| NUL_IGNORERES | Tror 0,05 = 0,5 (overser nul som pladsholder) | 0,05 = 0,5 | Hundredekvadrat: 5 felter vs. 50 felter. Penge: 5 øre vs. 50 øre. | Læs tal med pladsnavne: "nul tiendedele og fem hundrededele". |
| BRØK_KOMMA | Tror 0,5 = 1/5, eller 0,25 = 1/25 | 0,5 = 1/5 | Dobbelt-tallinjen viser 1/5 = 0,2 og 1/2 = 0,5 på samme linje. "0,5 er fem tiendedele = 5/10 = 1/2." | Peg på faldgruben: tallet efter kommaet er ikke nævneren. |
| PLADS_FORKERT | Lægger til på den forkerte plads | 3,95 + 0,1 = 3,96 | Positionstavlen viser, hvilken kolonne 0,1 hører til (tiendedele). | Navngiv kolonnerne højt: tiendedele, hundrededele. |
| ENHED_FORKERT | Blander m/dm/cm eller kr/øre (fx ganger med 10 i stedet for 100) | 1,25 m = 12,5 cm | Målebåndet viser 1 m = 100 cm og tæller centimeterne. | Brug en rigtig lineal/meterstok. |
| AFRUNDING_TRUNKERER | Skærer cifre af i stedet for at runde | 2,67 ≈ 2,6 | Tallinjen viser, at 2,67 ligger tættest på 2,7. | Find de to nabotal på tallinjen og se, hvilket der er tættest på. |
| INGEN_IMELLEM | Tror der ikke findes tal mellem to "nabo"-decimaltal | "der er ingen tal mellem 0,3 og 0,4" | Zoom-tallinjen zoomer ind på intervallet og viser 0,31, 0,32 … 0,39. | Zoom ind sammen og find tal imellem. |
| KÆDE_AFRUNDING | Afrunder i flere trin | 3,48 → 3,5 → 4 | Tallinjen viser, at 3,48 ligger tættest på 3. | Kig kun på cifferet lige efter afrundingspladsen. |

## Frederik (brøker)

| ID | Misforståelse | Eksempel | Feedback på siden | Råd til mentoren |
|---|---|---|---|---|
| STOR_NÆVNER_STOR_BRØK | Tror større nævner = større brøk | 1/8 > 1/4 | Brøkvæggen viser 1/4 og 1/8 side om side: "Jo flere stykker, kagen skæres i, jo mindre er hvert stykke." | Del en rigtig ting i 4 og i 8. |
| TÆLLER_NÆVNER_HVER_FOR_SIG | Lægger tællere og nævnere sammen hver for sig | 1/2 + 1/4 = 2/6 / 3/10 + 4/10 = 7/20 | Chokoladebaren viser, at stykkerne ikke ændrer størrelse, når man lægger dem sammen: "Nævneren fortæller stykkernes størrelse – den ændrer sig ikke." | Spørg: "Hvor store er stykkerne? Hvor mange har du?" |
| ULIGE_DELE | Godtager ulige store stykker som brøkdele | kalder en ulige delt pizza "fjerdedele" | Stykkerne lægges oven på hinanden, så forskellen ses. | Fair/ikke fair-deling med papir, der foldes. |
| DEL_DEL | Sammenligner farvet med ikke-farvet i stedet for med det hele | 3 af 5 farvet kaldes 3/2 | Hele figuren tælles op: "Nævneren er alle stykkerne – også dem uden farve." | Tæl alle stykker først (nævneren), så de farvede. |
| TÆLLER_NÆVNER_BYTTET | Bytter om på tæller og nævner | 3 af 4 farvet kaldes 4/3 | "Nævneren står nederst og fortæller, hvor mange stykker det hele er delt i." | Sig "tre fjerdedele" og skriv det sammen. |
| BRØK_AF_ANTAL_DIVISION | Deler med tælleren i stedet for nævneren, eller glemmer at gange | 2/3 af 12 = 6 eller = 4 | 12 ting fordeles i 3 grupper, og 2 grupper fremhæves. | Brug rigtige ting fordelt i skåle. |
| BLANDET_TAL | Forveksler 7/4 og 1 3/4 forkert (fx 7/4 = 7 3/4 eller 1 7/4) | 7/4 = 1 7/4 | Tallinjen viser fjerdedele over 1. | Tæl fjerdedele på tallinjen forbi 1. |
| HALVDEL_REFERENCE | Bruger ikke 1/2 som pejlemærke, gætter | 3/8 > 4/7 | Brøkvæggen med en streg ved 1/2. | Spørg: "Er det mere eller mindre end en halv?" |
