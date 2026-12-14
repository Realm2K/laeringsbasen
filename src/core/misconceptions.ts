/**
 * Katalog over misforståelser. Spejles i docs/misforstaaelser.md (testes).
 * - feedback: kort tekst, som barnet ser/hører ved et forkert svar (generatorer kan give mere specifik tekst)
 * - mentor: enkelt sprog til mentor-overblikket ("Vælger tit … – arbejd med …")
 */
export const MISCONCEPTIONS = {
  // Leonora
  CIFFERVENDING: {
    world: 'smaa-tal',
    navn: 'Cifrene byttes om',
    feedback: 'Se, de to tal har de samme cifre, men tierne er forskellige. Tieren først!',
    mentor: 'Bytter tit om på tiere og enere (fx 27 i stedet for 72) – byg begge tal med blå tierstænger og brug "Tallet vender".',
  },
  ENER_FØRST: {
    world: 'smaa-tal',
    navn: 'Kigger på enerne først',
    feedback: 'Tieren først! Vi kigger på de blå tierstænger, før vi kigger på enerne.',
    mentor: 'Sammenligner tit enerne før tierne – dæk enerne til og sammenlign kun de blå tierstænger først.',
  },
  STØRST_SYMBOL: {
    world: 'smaa-tal',
    navn: 'Forveksler < og >',
    feedback: 'Den tunge side går ned. Den åbne side vender mod det største tal.',
    mentor: 'Forveksler tegnene < og > – brug vippen og lad den åbne side "pege" mod det største tal.',
  },
  STORE_TING: {
    world: 'smaa-tal',
    navn: 'Det der fylder mest, har flest',
    feedback: 'Lad os sætte dem sammen i par. Den, der har nogle tilbage uden makker, har flest.',
    mentor: 'Tror at det, der fylder mest (store eller spredte ting), er flest – brug pardansen og par ting én til én.',
  },
  FÆRREST_FLEST: {
    world: 'smaa-tal',
    navn: 'Blander flest og færrest',
    feedback: 'Lyt til spørgsmålet igen. Vi leder efter den modsatte.',
    mentor: 'Blander ordene flest/færrest eller størst/mindst – øv ordene med rigtige ting.',
  },
  TALLINJE_RETNING: {
    world: 'smaa-tal',
    navn: 'Retning på tallinjen',
    feedback: 'Frøen starter ved 0. Jo flere hop, jo længere til højre, og jo større er tallet.',
    mentor: 'Er usikker på, at tal til højre på tallinjen er større – gå tallinjen med skridt på gulvet.',
  },
  ET_FOR_MEGET: {
    world: 'smaa-tal',
    navn: 'Tæller ét for meget eller lidt',
    feedback: 'Lad os hoppe sammen, ét hop ad gangen.',
    mentor: 'Tæller ét for meget eller for lidt ved "ét mere/ét mindre" – tæl videre fra tallet.',
  },
  TI_SOM_ÉN: {
    world: 'smaa-tal',
    navn: 'Ti mere bliver til én mere',
    feedback: 'Ti mere er én blå tierstang mere.',
    mentor: 'Lægger 1 til, når der skal lægges 10 til – brug blå tierstænger.',
  },
  // Frederik – decimaltal
  LANGT_ER_STORT: {
    world: 'brok-decimal',
    navn: 'Flere cifre = større',
    feedback: 'Flere cifre gør ikke et decimaltal større. Stil kommaerne under hinanden og fyld nuller på.',
    mentor: 'Vælger tit det tal med flest cifre (fx 0,25 > 0,5) – arbejd med zoom-tallinjen og hundredekvadratet.',
  },
  KORT_ER_STORT: {
    world: 'brok-decimal',
    navn: 'Færre cifre = større',
    feedback: 'Fyld nuller på, så tallene har lige mange decimaler. Så kan du sammenligne ciffer for ciffer.',
    mentor: 'Tror at færre decimaler betyder større (fx 0,4 > 0,45) – fyld nuller på og zoom ind på tallinjen.',
  },
  TO_HELE_TAL: {
    world: 'brok-decimal',
    navn: 'Ser tallet som to hele tal',
    feedback: 'Tallet efter kommaet er ikke et selvstændigt tal. 10 tiendedele veksles til 1 hel.',
    mentor: 'Ser 3,12 som "3" og "12" hver for sig – brug positionstavlen med veksling og penge.',
  },
  HØJREJUSTERET: {
    world: 'brok-decimal',
    navn: 'Stiller op fra højre',
    feedback: 'Komma under komma! Så står tiendedele under tiendedele.',
    mentor: 'Stiller decimaltal op fra højre i stedet for ved kommaet – tegn kommastregen først.',
  },
  NUL_IGNORERES: {
    world: 'brok-decimal',
    navn: 'Overser nullet',
    feedback: 'Nullet holder pladsen. 0,05 er 5 hundrededele, men 0,5 er 5 tiendedele.',
    mentor: 'Overser nul som pladsholder (tror 0,05 = 0,5) – brug hundredekvadrat og øre/kroner.',
  },
  BRØK_KOMMA: {
    world: 'brok-decimal',
    navn: '0,5 = 1/5-fælden',
    feedback: 'Tallet efter kommaet er ikke nævneren. 0,5 er fem tiendedele = 5/10 = 1/2.',
    mentor: 'Tror at 0,5 = 1/5 eller 0,25 = 1/25 – brug dobbelt-tallinjen og brøkvæggen med decimaltal.',
  },
  PLADS_FORKERT: {
    world: 'brok-decimal',
    navn: 'Forkert plads',
    feedback: 'Se på kolonnerne. 0,1 er én tiendedel, og 0,01 er én hundrededel.',
    mentor: 'Lægger til på den forkerte plads (fx 3,95 + 0,1 = 3,96) – brug positionstavlen og sig kolonnenavnene højt.',
  },
  ENHED_FORKERT: {
    world: 'brok-decimal',
    navn: 'Forkert omregning af enheder',
    feedback: '1 meter er 100 centimeter, og 1 krone er 100 øre.',
    mentor: 'Blander m/dm/cm eller kr./øre – brug målebåndet og pengene.',
  },
  AFRUNDING_TRUNKERER: {
    world: 'brok-decimal',
    navn: 'Skærer af i stedet for at afrunde',
    feedback: 'Find de to nabotal på tallinjen og se, hvilket tallet ligger tættest på.',
    mentor: 'Skærer cifre af i stedet for at afrunde – find nabotallene på tallinjen.',
  },
  INGEN_IMELLEM: {
    world: 'brok-decimal',
    navn: 'Ingen tal imellem',
    feedback: 'Zoom ind! Mellem to decimaltal er der altid flere tal.',
    mentor: 'Tror der ikke er tal mellem fx 0,3 og 0,4 – zoom ind på zoom-tallinjen.',
  },
  KÆDE_AFRUNDING: {
    world: 'brok-decimal',
    navn: 'Afrunder i flere trin',
    feedback: 'Afrund i ét trin: kig kun på cifferet lige efter den plads, du afrunder til.',
    mentor: 'Afrunder i kæde (3,48 → 3,5 → 4) – kig kun på ét ciffer og brug tallinjen.',
  },
  // Frederik – brøker
  STOR_NÆVNER_STOR_BRØK: {
    world: 'brok-decimal',
    navn: 'Større nævner = større brøk',
    feedback: 'Jo flere stykker det hele deles i, jo mindre bliver hvert stykke.',
    mentor: 'Tror at 1/8 > 1/4, fordi 8 > 4 – brug brøkvæggen og del rigtige ting.',
  },
  TÆLLER_NÆVNER_HVER_FOR_SIG: {
    world: 'brok-decimal',
    navn: 'Lægger tællere og nævnere sammen',
    feedback: 'Nævneren fortæller stykkernes størrelse. Den ændrer sig ikke, når du lægger stykker sammen.',
    mentor: 'Lægger tæller og nævner sammen hver for sig (fx 3/10 + 4/10 = 7/20) – spørg "hvor store er stykkerne?".',
  },
  ULIGE_DELE: {
    world: 'brok-decimal',
    navn: 'Godtager ulige dele',
    feedback: 'Brøkdele skal være lige store. Se, stykkerne er ikke lige store.',
    mentor: 'Godtager ulige store stykker som brøkdele – fold papir og tjek, om stykkerne er lige store.',
  },
  DEL_DEL: {
    world: 'brok-decimal',
    navn: 'Farvet mod ikke-farvet',
    feedback: 'Nævneren er alle stykkerne i det hele – også dem uden farve.',
    mentor: 'Sammenligner farvede med ikke-farvede stykker i stedet for med det hele – tæl alle stykker først.',
  },
  TÆLLER_NÆVNER_BYTTET: {
    world: 'brok-decimal',
    navn: 'Bytter tæller og nævner',
    feedback: 'Nævneren står nederst og fortæller, hvor mange stykker det hele er delt i.',
    mentor: 'Bytter om på tæller og nævner – sig brøken højt ("tre fjerdedele") mens han skriver.',
  },
  BRØK_AF_ANTAL_DIVISION: {
    world: 'brok-decimal',
    navn: 'Brøk af et antal',
    feedback: 'Del først i lige store grupper (nævneren), og tag så det antal grupper, tælleren siger.',
    mentor: 'Regner forkert med brøk af et antal – fordel rigtige ting i grupper.',
  },
  BLANDET_TAL: {
    world: 'brok-decimal',
    navn: 'Blandede tal',
    feedback: 'Tæl stykkerne på tallinjen forbi 1. Hver gang du har en hel, flyttes den over til de hele.',
    mentor: 'Er usikker på uægte brøker og blandede tal – tæl brøkdele på tallinjen forbi 1.',
  },
  HALVDEL_REFERENCE: {
    world: 'brok-decimal',
    navn: 'Bruger ikke en halv som pejlemærke',
    feedback: 'Er brøken mere eller mindre end en halv? Det er et godt pejlemærke.',
    mentor: 'Bruger ikke 1/2 som pejlemærke ved sammenligning – spørg "mere eller mindre end en halv?".',
  },
} as const satisfies Record<string, { world: 'smaa-tal' | 'brok-decimal'; navn: string; feedback: string; mentor: string }>

export type MisconceptionId = keyof typeof MISCONCEPTIONS
export const MISCONCEPTION_IDS = Object.keys(MISCONCEPTIONS) as MisconceptionId[]
