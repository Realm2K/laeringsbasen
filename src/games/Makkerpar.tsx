/** Spil: "Makkerpar" – vendespil med brøk, decimaltal, hundredekvadrat og penge. Fælder som 0,5 og 1/5. */
import { useMemo, useState } from 'react'
import { formatFraction, formatQ } from '../core/format'
import { type Q, q } from '../core/q'
import { createRng, hashSeed } from '../core/rng'
import { FractionShape, Grid100 } from '../components/manip/fred'
import type { GameProps } from '../screens/GameScreen'
import { Score } from './common'
import { sfx } from '../speech/sound'

type Face = { kind: 'broek' | 'decimal' | 'grid' | 'pizza' | 'procent'; value: Q }
interface Card {
  id: number
  pair: number
  face: Face
}

const POOL: [number, number][] = [
  [1, 2],
  [1, 4],
  [3, 4],
  [1, 5],
  [2, 5],
  [1, 10],
  [3, 10],
  [7, 10],
  [1, 20],
  [3, 20],
]

function deal(seed: number): Card[] {
  const rng = createRng(seed)
  // altid mindst én fælde: 1/2 og 1/5 i samme spil (0,5 vs 1/5)
  const rest = rng.shuffle(POOL.filter(([n, d]) => !(n === 1 && (d === 2 || d === 5)))).slice(0, 4)
  const chosen: [number, number][] = [[1, 2], [1, 5], ...rest]
  const cards: Card[] = []
  chosen.forEach(([n, d], i) => {
    const v = q(n, d)
    const kinds: Face['kind'][] = rng.shuffle(['broek', 'grid', 'pizza', 'procent'] as Face['kind'][])
    const first: Face['kind'] = d <= 10 && d !== 3 && rng.chance(0.5) ? 'pizza' : 'broek'
    const other = kinds.find((k) => k !== first && (k !== 'pizza' || d <= 10)) ?? 'grid'
    cards.push({ id: cards.length, pair: i, face: { kind: first, value: v } })
    cards.push({ id: cards.length, pair: i, face: { kind: other === 'broek' ? 'decimal' : rng.chance(0.6) ? 'decimal' : other, value: v } })
  })
  return rng.shuffle(cards)
}

function FaceView({ f }: { f: Face }) {
  switch (f.kind) {
    case 'broek':
      return <span className="mp-num">{formatFraction(f.value)}</span>
    case 'decimal':
      return <span className="mp-num tabular">{formatQ(f.value)}</span>
    case 'procent':
      return <span className="mp-num tabular">{formatQ(q(f.value.n * 100, f.value.d))} %</span>
    case 'grid':
      return <Grid100 filled={(f.value.n * 100) / f.value.d} caption={false} />
    case 'pizza':
      return <FractionShape shape="pizza" n={f.value.n} d={f.value.d} />
  }
}

function sayFace(f: Face): string {
  if (f.kind === 'broek') return `brøken ${formatFraction(f.value)}`
  if (f.kind === 'decimal') return `decimaltallet ${formatQ(f.value)}`
  if (f.kind === 'procent') return `${formatQ(q(f.value.n * 100, f.value.d))} procent`
  if (f.kind === 'grid') return `hundredekvadrat med ${(f.value.n * 100) / f.value.d} felter farvet`
  return `pizza delt i ${f.value.d} stykker, ${f.value.n} farvet`
}

export default function Makkerpar({ onAttempt, onFinish }: GameProps) {
  const cards = useMemo(() => deal(hashSeed('mp', Date.now())), [])
  const [open, setOpen] = useState<number[]>([])
  const [found, setFound] = useState<number[]>([])
  const [tries, setTries] = useState(0)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const pairs = cards.length / 2

  const flip = (c: Card): void => {
    if (busy || open.includes(c.id) || found.includes(c.pair)) return
    sfx.tap()
    const nextOpen = [...open, c.id]
    setOpen(nextOpen)
    if (nextOpen.length < 2) return
    const [x, y] = nextOpen.map((id) => cards.find((k) => k.id === id)!) as [Card, Card]
    setTries((t) => t + 1)
    if (x.pair === y.pair) {
      sfx.correct()
      onAttempt(true, undefined, 'br1-bro')
      const nf = [...found, x.pair]
      setFound(nf)
      setOpen([])
      setNote(`Par! ${formatFraction(x.face.value)} = ${formatQ(x.face.value)}`)
      if (nf.length === pairs) window.setTimeout(() => onFinish({ correct: pairs, total: tries + 1, text: `Alle ${pairs} par fundet på ${tries + 1} forsøg.` }), 900)
    } else {
      // fælden: 1/5 og 0,5 eller 1/2 og 0,2 – tegnene ligner hinanden
      const vals = [x.face.value, y.face.value].map((v) => `${v.n}/${v.d}`).sort().join(' ')
      const trap = vals === '1/2 1/5'
      if (trap) {
        onAttempt(false, 'BRØK_KOMMA', 'br1-bro')
        setNote('Pas på fælden: 1/5 er ikke 0,5. 1/5 = 2/10 = 0,2 – og 1/2 = 5/10 = 0,5.')
      } else setNote(null)
      setBusy(true)
      window.setTimeout(() => {
        setOpen([])
        setBusy(false)
      }, 1400)
    }
  }

  return (
    <div className="game mp">
      <Score items={[{ label: 'Par', value: `${found.length}/${pairs}` }, { label: 'Forsøg', value: tries }]} />
      <p className="muted">Find kort med samme værdi. Brøk, decimaltal, procent og billeder kan være makkere.</p>
      <div className="mp-grid">
        {cards.map((c) => {
          const shown = open.includes(c.id) || found.includes(c.pair)
          return (
            <button
              type="button"
              key={c.id}
              className={`mp-card${shown ? ' up' : ''}${found.includes(c.pair) ? ' found' : ''}`}
              onClick={() => flip(c)}
              aria-label={shown ? sayFace(c.face) : 'Skjult kort'}
              aria-pressed={shown}
            >
              {shown ? <FaceView f={c.face} /> : <span className="mp-back" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
      <p className="mp-note" role="status">
        {note ?? ' '}
      </p>
    </div>
  )
}
