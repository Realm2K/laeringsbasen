import type { Generator } from './types'
import * as L from './leonora'
import * as D from './decimal'
import * as B from './broek'

export interface ActivityDef {
  id: string
  title: string
  generator: Generator
}

const def = (id: string, title: string, generator: Generator): ActivityDef => ({ id, title, generator: (p) => entalRettet(generator(p)) })

const ENTAL: Record<string, string> = {
  hundrededele: 'hundrededel',
  tiendedele: 'tiendedel',
  tusindedele: 'tusindedel',
  felter: 'felt',
  stykker: 'stykke',
  grupper: 'gruppe',
  klodser: 'klods',
  tiere: 'tier',
  enere: 'ener',
}
const ENTAL_RE = new RegExp(`(^|[^\\d,])1 (${Object.keys(ENTAL).join('|')})\\b`, 'g')

/** "1 hundrededele" → "1 hundrededel" i alle tekster i en opgave (tal sættes ind i skabeloner, så ental kan ikke skrives fast). */
export function ental(t: string): string {
  return t.replace(ENTAL_RE, (_, pre: string, w: string) => `${pre}1 ${ENTAL[w] ?? w}`)
}

function entalRettet<T>(x: T): T {
  if (typeof x === 'string') return ental(x) as T
  if (Array.isArray(x)) return x.map(entalRettet) as T
  if (x && typeof x === 'object' && !('n' in x && 'd' in x)) {
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === 'id' || k === 'type' || k === 'activity' || k === 'skill' ? v : entalRettet(v)])) as T
  }
  return x
}

/** Alle aktivitetstyper (spil ligger i src/games). */
export const ACTIVITIES: Record<string, ActivityDef> = Object.fromEntries(
  [
    // Leonora
    def('l-flest', 'Tryk på den, der har flest', L.genFlest),
    def('l-faerrest', 'Tryk på den, der har færrest', L.genFaerrest),
    def('l-parring', 'Pardans: sæt dem i par', L.genParring),
    def('l-tierramme', 'Tierrammer: hvem har flest?', L.genTierramme),
    def('l-fyld-tierramme', 'Fyld tierrammen', L.genFyldTierramme),
    def('l-prikker', 'Prikmønstre', L.genPrikker),
    def('l-find-taarn', 'Find tårnet', L.genFindTaarn),
    def('l-hoejeste-taarn', 'Højeste og laveste tårn', L.genHoejesteTaarn),
    def('l-taarne-orden', 'Byg en trappe', L.genTaarneOrden),
    def('l-tallinje-stoerst', 'Tallinjen: hvem er størst?', L.genTallinjeStoerst),
    def('l-placer', 'Hvor bor tallet?', L.genPlacer),
    def('l-et-mere', 'Én mere, én mindre', L.genEtMere),
    def('l-byg-tal', 'Byg tallet', L.genBygTal),
    def('l-hvilket-tal', 'Hvilket tal viser klodserne?', L.genHvilketTal),
    def('l-sammenlign-tal', 'Hvilket tal er størst?', L.genSammenlignTal),
    def('l-tal-vender', 'Tallet vender', L.genTalVender),
    def('l-raekkefolge', 'Læg tallene i rækkefølge', L.genRaekkefolge),
    def('l-ti-mere', 'Ti mere, ti mindre', L.genTiMere),
    def('l-tegn', 'Vælg tegnet', L.genTegn),
    def('l-mellem', 'Hvilket tal bor imellem?', L.genMellem),
    def('l-passer', 'Passer det?', L.genPasser),
    // Decimaltal
    def('d-farv', 'Farv decimaltallet', D.genFarv),
    def('d-aflaes', 'Aflæs decimaltallet', D.genAflaes),
    def('d-maal', 'Meter, decimeter og centimeter', D.genMaal),
    def('d-penge', 'Kroner og øre', D.genPenge),
    def('d-byg', 'Byg i positionstavlen', D.genByg),
    def('d-mere', '0,1 mere – 0,01 mere', D.genMere),
    def('d-ciffervaerdi', 'Cifferets værdi', D.genCifferVaerdi),
    def('d-stoerst', 'Hvilket tal er størst?', D.genStoerst),
    def('d-tegn', 'Vælg tegnet', D.genTegnDecimal),
    def('d-find-fejlen', 'Find fejlen', D.genFindFejlen),
    def('d-ordne', 'Sortér decimaltal', D.genOrdne),
    def('d-placer', 'Placér på tallinjen', D.genPlacerDecimal),
    def('d-midt', 'Midt imellem', D.genMidt),
    def('d-taettest', 'Tættest på 1', D.genTaettest),
    def('d-plus-minus', 'Plus og minus', D.genPlusMinus),
    def('d-op-til-1', 'Hvad mangler op til 1?', D.genOpTil1),
    def('d-butik-regn', 'Regn i butikken', D.genButikRegn),
    def('d-afrund', 'Afrunding', D.genAfrund),
    def('d-overslag', 'Overslag', D.genOverslag),
    def('d-oversaet', 'Oversæt mellem repræsentationer', D.genOversaet),
    // Brøker og broen
    def('b-fair', 'Fair deling?', B.genFair),
    def('b-hvilken-figur', 'Hvilken figur viser brøken?', B.genHvilkenFigur),
    def('b-hvor-stor-del', 'Hvor stor en del?', B.genHvorStorDel),
    def('b-sammenlign', 'Sammenlign brøker', B.genSammenlignBroek),
    def('b-benchmark', 'Mere eller mindre end en halv?', B.genBenchmark),
    def('b-lige-store', 'Lige store brøker', B.genLigeStore),
    def('b-placer', 'Brøker på tallinjen', B.genBroekPlacer),
    def('b-blandede', 'Blandede tal', B.genBlandede),
    def('b-af-antal', 'Brøk af et antal', B.genAfAntal),
    def('b-plus-minus', 'Plus og minus med brøker', B.genBroekPlusMinus),
    def('b-op-til-hel', 'Hvad mangler op til en hel?', B.genOpTilHel),
    def('br-broek-decimal', 'Brøk ⇄ decimaltal', B.genBroekDecimal),
    def('br-faelden', 'Faldgruben: 0,5 er ikke 1/5', B.genFaelden),
  ].map((a) => [a.id, a]),
)
