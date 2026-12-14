import type { GameDef, Skill } from './types'

/**
 * Skill-grafen for begge verdener. Tilføj en ny færdighed her (se README).
 * `activities` peger på generatorer i src/generators/registry.ts.
 */
export const SKILLS: Skill[] = [
  // ───────── Verden 1: "Hvem er størst?" (1. klasse) ─────────
  {
    id: 'l1-flest5', world: 'smaa-tal', module: 'leonora', icon: 'aeble',
    title: 'Hvem har flest?', mentorTitle: 'Hvem har flest? (0–5) – mængder og en-til-en-parring',
    prerequisites: [], maxLevel: 3,
    activities: [{ id: 'l-flest' }, { id: 'l-parring' }, { id: 'l-faerrest', minLevel: 2 }],
  },
  {
    id: 'l2-flest10', world: 'smaa-tal', module: 'leonora', icon: 'tierramme',
    title: 'Flest op til 10', mentorTitle: 'Hvem har flest? (0–10) – tierrammer og prikmønstre',
    prerequisites: ['l1-flest5'], maxLevel: 3,
    activities: [{ id: 'l-tierramme' }, { id: 'l-fyld-tierramme' }, { id: 'l-prikker' }, { id: 'l-faerrest', minLevel: 2 }],
  },
  {
    id: 'l3-trappe', world: 'smaa-tal', module: 'leonora', icon: 'trappe',
    title: 'Talsti og trappe', mentorTitle: 'Talsti og trappe (0–10) – tårne af klodser, tallet hører til højden',
    prerequisites: ['l2-flest10'], maxLevel: 3,
    activities: [{ id: 'l-find-taarn' }, { id: 'l-hoejeste-taarn' }, { id: 'l-taarne-orden' }],
  },
  {
    id: 'l4-tallinje', world: 'smaa-tal', module: 'leonora', icon: 'tallinje',
    title: 'Tallinjen', mentorTitle: 'Tallinjen (0–10 og 0–20) – længere til højre er større',
    prerequisites: ['l3-trappe'], maxLevel: 3,
    activities: [{ id: 'l-tallinje-stoerst' }, { id: 'l-placer' }, { id: 'l-et-mere' }],
  },
  {
    id: 'l5-teen', world: 'smaa-tal', module: 'leonora', icon: 'tierstang',
    title: 'Tal fra 11 til 20', mentorTitle: 'Tal 11–20 – én blå tierstang og orange enere',
    prerequisites: ['l4-tallinje'], maxLevel: 3,
    activities: [{ id: 'l-byg-tal' }, { id: 'l-hvilket-tal' }, { id: 'l-sammenlign-tal' }],
  },
  {
    id: 'l6-tieren-foerst', world: 'smaa-tal', module: 'leonora', icon: 'tieren',
    title: 'Tieren først!', mentorTitle: 'Tocifrede tal op til 100 – Tieren først! (vending af cifre)',
    prerequisites: ['l5-teen'], maxLevel: 4,
    activities: [
      { id: 'l-sammenlign-tal' }, { id: 'l-tal-vender' }, { id: 'l-byg-tal' }, { id: 'l-hvilket-tal' },
      { id: 'l-raekkefolge', minLevel: 2 }, { id: 'l-ti-mere', minLevel: 2 },
    ],
  },
  {
    id: 'l7-tegn', world: 'smaa-tal', module: 'leonora', icon: 'vippe',
    title: 'Tegnene < > =', mentorTitle: 'Tegnene < > = – fra vippe til tegn',
    prerequisites: ['l6-tieren-foerst'], maxLevel: 4,
    activities: [{ id: 'l-tegn' }],
  },

  // ───────── Verden 2: "Brøk- og decimalbasen" (4. klasse) ─────────
  {
    id: 'd1-tiendedele', world: 'brok-decimal', module: 'decimal', icon: 'stang',
    title: 'Tiendedele', mentorTitle: 'Tiendedele – én hel delt i 10, 0,1 = 1/10, 1 m = 10 dm',
    prerequisites: [], maxLevel: 3,
    activities: [{ id: 'd-farv' }, { id: 'd-aflaes' }, { id: 'd-maal' }],
  },
  {
    id: 'd2-hundrededele', world: 'brok-decimal', module: 'decimal', icon: 'kvadrat',
    title: 'Hundrededele', mentorTitle: 'Hundrededele – hundredekvadrat, kroner/øre, m/cm',
    prerequisites: ['d1-tiendedele'], maxLevel: 3,
    activities: [{ id: 'd-farv' }, { id: 'd-aflaes' }, { id: 'd-penge' }, { id: 'd-maal' }, { id: 'd-oversaet', minLevel: 2 }],
  },
  {
    id: 'd3-pladsvaerdi', world: 'brok-decimal', module: 'decimal', icon: 'positionstavle',
    title: 'Pladsværdi', mentorTitle: 'Pladsværdi med komma – positionstavle og veksling',
    prerequisites: ['d2-hundrededele'], maxLevel: 4,
    activities: [{ id: 'd-byg' }, { id: 'd-mere' }, { id: 'd-ciffervaerdi' }, { id: 'd-oversaet' }],
  },
  {
    id: 'd4-sammenlign', world: 'brok-decimal', module: 'decimal', icon: 'sammenlign',
    title: 'Sammenlign decimaltal', mentorTitle: 'Sammenligning af decimaltal – komma under komma, fyld nuller på',
    prerequisites: ['d3-pladsvaerdi'], maxLevel: 4,
    activities: [{ id: 'd-stoerst' }, { id: 'd-tegn' }, { id: 'd-find-fejlen' }],
  },
  {
    id: 'd5-tallinje', world: 'brok-decimal', module: 'decimal', icon: 'zoom',
    title: 'Tallinjen', mentorTitle: 'Ordne og placere decimaltal på tallinjen',
    prerequisites: ['d4-sammenlign'], maxLevel: 4,
    activities: [{ id: 'd-ordne' }, { id: 'd-placer' }, { id: 'd-midt' }, { id: 'd-taettest', minLevel: 2 }],
  },
  {
    id: 'd6-plusminus', world: 'brok-decimal', module: 'decimal', icon: 'kurv',
    title: 'Plus og minus', mentorTitle: 'Plus og minus med decimaltal – komma under komma, penge som støtte',
    prerequisites: ['d3-pladsvaerdi'], maxLevel: 4,
    activities: [{ id: 'd-plus-minus' }, { id: 'd-butik-regn' }],
  },
  {
    id: 'd7-afrunding', world: 'brok-decimal', module: 'decimal', icon: 'maal', challenge: true,
    title: 'Afrunding (udfordring)', mentorTitle: 'Afrunding og overslag (udfordring)',
    prerequisites: ['d5-tallinje'], maxLevel: 3,
    activities: [{ id: 'd-afrund' }, { id: 'd-overslag' }],
  },
  {
    id: 'b1-lige-dele', world: 'brok-decimal', module: 'broek', icon: 'pizza',
    title: 'Lige store dele', mentorTitle: 'Lige store dele – fair/ikke fair deling, stambrøker',
    prerequisites: [], maxLevel: 3,
    activities: [{ id: 'b-fair' }, { id: 'b-hvilken-figur' }],
  },
  {
    id: 'b2-taeller-naevner', world: 'brok-decimal', module: 'broek', icon: 'broek',
    title: 'Tæller og nævner', mentorTitle: 'Tæller og nævner – pizza, chokoladebar og tallinje',
    prerequisites: ['b1-lige-dele'], maxLevel: 3,
    activities: [{ id: 'b-hvor-stor-del' }],
  },
  {
    id: 'b3-sammenlign', world: 'brok-decimal', module: 'broek', icon: 'vaeg',
    title: 'Sammenlign brøker', mentorTitle: 'Sammenlign brøker – samme nævner, samme tæller, tæt på 1/2',
    prerequisites: ['b2-taeller-naevner'], maxLevel: 3,
    activities: [{ id: 'b-sammenlign' }],
  },
  {
    id: 'b4-lige-store', world: 'brok-decimal', module: 'broek', icon: 'kage',
    title: 'Lige store brøker', mentorTitle: 'Lige store brøker – brøkvæg og "skær kagen i flere stykker"',
    prerequisites: ['b3-sammenlign'], maxLevel: 3,
    activities: [{ id: 'b-lige-store' }],
  },
  {
    id: 'b5-tallinje', world: 'brok-decimal', module: 'broek', icon: 'tallinje',
    title: 'Brøker på tallinjen', mentorTitle: 'Brøker på tallinjen, også over 1 – blandede tal',
    prerequisites: ['b4-lige-store'], maxLevel: 3,
    activities: [{ id: 'b-placer' }, { id: 'b-blandede', minLevel: 2 }],
  },
  {
    id: 'b6-af-antal', world: 'brok-decimal', module: 'broek', icon: 'grupper',
    title: 'Brøk af et antal', mentorTitle: 'Brøk af et antal – fx 1/3 af 12 i 3 grupper',
    prerequisites: ['b2-taeller-naevner'], maxLevel: 3,
    activities: [{ id: 'b-af-antal' }],
  },
  {
    id: 'b7-plus-minus', world: 'brok-decimal', module: 'broek', icon: 'plus',
    title: 'Plus og minus med brøker', mentorTitle: 'Plus og minus med samme nævner',
    prerequisites: ['b3-sammenlign'], maxLevel: 3,
    activities: [{ id: 'b-plus-minus' }],
  },
  {
    id: 'br1-bro', world: 'brok-decimal', module: 'bro', icon: 'bro',
    title: 'Broen: brøk ⇄ decimal', mentorTitle: 'Broen mellem brøker og decimaltal (0,5 er ikke 1/5)',
    prerequisites: ['d2-hundrededele', 'b4-lige-store'], maxLevel: 3,
    activities: [{ id: 'br-broek-decimal' }, { id: 'br-faelden' }],
  },
]

export const SKILLS_BY_ID: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]))

export const GAMES: GameDef[] = [
  { id: 'hoejest-vinder', world: 'smaa-tal', title: 'Højest vinder', description: 'Træk et kort. Vippen viser, hvem der vinder.', skill: 'l6-tieren-foerst', requires: ['l3-trappe'], icon: 'kort' },
  { id: 'gaet-mit-tal', world: 'smaa-tal', title: 'Gæt mit tal', description: 'Find det hemmelige tal. Tallinjen bliver mindre og mindre.', skill: 'l4-tallinje', requires: ['l4-tallinje'], icon: 'gaet' },
  { id: 'talgaden', world: 'smaa-tal', title: 'Hvem bor længst henne?', description: 'Dyrene flytter ind i husene på talgaden.', skill: 'l4-tallinje', requires: ['l4-tallinje'], icon: 'hus' },
  { id: 'ram-tallet', world: 'brok-decimal', title: 'Ram tallet', description: 'Skyd markøren så tæt på tallet som muligt. Zoom viser, hvor tæt du ramte.', skill: 'd5-tallinje', requires: ['d4-sammenlign'], icon: 'sigte' },
  { id: 'butikken', world: 'brok-decimal', title: 'Butikken', description: 'Brug dit budget så godt som muligt, og regn byttepengene ud.', skill: 'd6-plusminus', requires: ['d3-pladsvaerdi'], icon: 'kurv' },
  { id: 'decimal-duel', world: 'brok-decimal', title: 'Decimal-duel', description: 'Placér cifferkort i positionstavlen og lav det største tal.', skill: 'd3-pladsvaerdi', requires: ['d2-hundrededele'], icon: 'duel' },
  { id: 'makkerpar', world: 'brok-decimal', title: 'Makkerpar', description: 'Vendespil: find brøk, decimaltal, kvadrat og penge, der hører sammen.', skill: 'br1-bro', requires: ['b4-lige-store'], icon: 'kort' },
]

export const GAMES_BY_ID: Record<string, GameDef> = Object.fromEntries(GAMES.map((g) => [g.id, g]))

export function skillsFor(world: Skill['world']): Skill[] {
  return SKILLS.filter((s) => s.world === world)
}
