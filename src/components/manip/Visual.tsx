import { createContext, useContext } from 'react'
import type { Visual as V } from '../../generators/types'
import { Aligned, Bar10, DoubleLine, FractionShape, FractionWall, Grid100, Groups, Money, PlaceValue, Tape, ZoomLine } from './fred'
import { Dots, HopLine, Mirror, Numeral, Objects, PairDance, Seesaw, Statement, TenFrame, Towers, TensOnesPic, Track } from './leo'

/**
 * Om tal-billedtekster (fx "0,3 = 30/100" under et hundredekvadrat) må vises.
 * Slået fra i selve opgaven (ville afsløre svaret), slået til i bevis og gennemregnede eksempler.
 */
export const CaptionContext = createContext(false)

/** Brede tegninger (tallinjer, stænger) får en hel linje for sig selv i en række – ellers bliver teksten ulæselig lille. */
const WIDE = new Set<V['type']>(['doubleline', 'zoomline', 'hopline', 'tape', 'bar10', 'fractionwall', 'aligned'])

/** Tegner en visualiserings-beskrivelse (ren data) med den rette manipulativ-komponent. */
export function Visual({ spec, interactive = false }: { spec: V; interactive?: boolean }) {
  const captions = useContext(CaptionContext)
  switch (spec.type) {
    case 'objects':
      return <Objects {...spec} />
    case 'tenframe':
      return <TenFrame count={spec.count} />
    case 'dots':
      return <Dots count={spec.count} />
    case 'towers':
      return <Towers {...spec} />
    case 'tensones':
      return <TensOnesPic value={spec.value} focus={spec.focus} />
    case 'hopline':
      return <HopLine {...spec} />
    case 'seesaw':
      return <Seesaw {...spec} />
    case 'mirror':
      return <Mirror a={spec.a} b={spec.b} />
    case 'pairdance':
      return <PairDance {...spec} />
    case 'numeral':
      return <Numeral value={spec.value} colorDigits={spec.colorDigits} tone={spec.tone} />
    case 'bar10':
      return <Bar10 filled={spec.filled} />
    case 'grid100':
      return <Grid100 filled={spec.filled} showPercent={spec.showPercent} caption={captions} />
    case 'zoomline':
      return <ZoomLine min={spec.min} max={spec.max} marks={spec.marks} zoomTo={spec.zoomTo} interactive={interactive} />
    case 'placevalue':
      return <PlaceValue value={spec.value} wholeDigits={spec.wholeDigits} places={spec.places} />
    case 'aligned':
      return <Aligned rows={spec.rows} places={spec.places} op={spec.op} result={spec.result} wrongRows={spec.wrongRows} />
    case 'money':
      return <Money ore={spec.ore} showTotal={captions} />
    case 'tape':
      return <Tape cm={spec.cm} maxCm={spec.maxCm} caption={captions} />
    case 'doubleline':
      return <DoubleLine max={spec.max} denominator={spec.denominator} marks={spec.marks} caption={captions} />
    case 'fraction':
      return <FractionShape shape={spec.shape} n={spec.n} d={spec.d} unequal={spec.unequal} whole={spec.whole} />
    case 'fractionwall':
      return <FractionWall rows={spec.rows} highlight={spec.highlight} showDecimals={spec.showDecimals} />
    case 'groups':
      return <Groups total={spec.total} groups={spec.groups} highlight={spec.highlight} />
    case 'statement':
      return <Statement a={spec.a} sign={spec.sign} b={spec.b} />
    case 'track':
      return <Track items={spec.items} />
    case 'row':
      // én ting uden billedtekst: ingen række (den ville gøre tegningen unødigt smal)
      if (spec.items.length === 1 && !spec.captions?.[0]) return <Visual spec={spec.items[0] as V} interactive={interactive} />
      return (
        <div className={`viz-row n${spec.items.length}${spec.items.some((it) => WIDE.has(it.type)) ? ' has-wide' : ''}`}>
          {spec.items.map((it, i) => (
            <figure key={i} className={`viz-row-item${WIDE.has(it.type) ? ' wide' : ''}`}>
              {/* har rækken sin egen billedtekst, skjules tegningens indbyggede (ellers står den der to gange) */}
              <CaptionContext.Provider value={captions && !spec.captions?.[i]}>
                <Visual spec={it} interactive={interactive} />
              </CaptionContext.Provider>
              {spec.captions?.[i] && <figcaption>{spec.captions[i]}</figcaption>}
            </figure>
          ))}
        </div>
      )
  }
}
