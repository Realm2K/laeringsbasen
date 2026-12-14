import { createContext, useContext } from 'react'
import type { Visual as V } from '../../generators/types'
import { Aligned, Bar10, DoubleLine, FractionShape, FractionWall, Grid100, Groups, Money, PlaceValue, Tape, ZoomLine } from './fred'
import { Dots, HopLine, Mirror, Numeral, Objects, PairDance, Seesaw, TenFrame, Towers, TensOnesPic } from './leo'

/**
 * Om tal-billedtekster (fx "0,3 = 30/100" under et hundredekvadrat) må vises.
 * Slået fra i selve opgaven (ville afsløre svaret), slået til i bevis og gennemregnede eksempler.
 */
export const CaptionContext = createContext(false)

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
      return <DoubleLine max={spec.max} denominator={spec.denominator} marks={spec.marks} />
    case 'fraction':
      return <FractionShape shape={spec.shape} n={spec.n} d={spec.d} unequal={spec.unequal} whole={spec.whole} />
    case 'fractionwall':
      return <FractionWall rows={spec.rows} highlight={spec.highlight} showDecimals={spec.showDecimals} />
    case 'groups':
      return <Groups total={spec.total} groups={spec.groups} highlight={spec.highlight} />
    case 'row':
      return (
        <div className={`viz-row n${spec.items.length}`}>
          {spec.items.map((it, i) => (
            <figure key={i} className="viz-row-item">
              <Visual spec={it} interactive={interactive} />
              {spec.captions?.[i] && <figcaption>{spec.captions[i]}</figcaption>}
            </figure>
          ))}
        </div>
      )
  }
}
