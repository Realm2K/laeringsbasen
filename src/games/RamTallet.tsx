/** Spil: "Ram tallet" – skyd markøren på tallinjen; zoom viser, hvor tæt du ramte. Stigende præcision. */
import { useMemo, useState } from 'react'
import { formatQ } from '../core/format'
import { type Q, abs, add, dec, div, lte, q, sub, toPixelFloat, truncTo } from '../core/q'
import { createRng, hashSeed } from '../core/rng'
import { Icon } from '../components/Icon'
import { ZoomLine } from '../components/manip/fred'
import type { GameProps } from '../screens/GameScreen'
import { Score } from './common'
import { sfx } from '../speech/sound'

interface Shot {
  min: Q
  max: Q
  target: Q
  res: Q
  label: string
}

function makeShots(seed: number): Shot[] {
  const rng = createRng(seed)
  const shots: Shot[] = []
  for (let i = 0; i < 2; i++) shots.push({ min: q(0), max: q(1), target: dec(rng.int(1, 9), 1), res: dec(1, 2), label: 'Tiendedele' })
  for (let i = 0; i < 2; i++) {
    let t = rng.int(11, 89)
    if (t % 10 === 0) t++
    shots.push({ min: q(0), max: q(1), target: dec(t, 2), res: dec(1, 2), label: 'Hundrededele' })
  }
  for (let i = 0; i < 2; i++) {
    const w = rng.int(1, 8)
    let t = rng.int(11, 89)
    if (t % 10 === 0) t++
    shots.push({ min: q(w), max: q(w + 1), target: add(q(w), dec(t, 2)), res: dec(1, 2), label: 'Hundrededele – andre hele' })
  }
  return shots
}

export default function RamTallet({ onAttempt, onFinish }: GameProps) {
  const shots = useMemo(() => makeShots(hashSeed('ram', Date.now())), [])
  const [i, setI] = useState(0)
  const [pin, setPin] = useState<Q | null>(null)
  const [fired, setFired] = useState<null | { dist: Q; points: number }>(null)
  const [score, setScore] = useState(0)
  const [hits, setHits] = useState(0)
  const s = shots[i]!
  const span = sub(s.max, s.min)

  const fire = (): void => {
    if (!pin) return
    const dist = abs(sub(pin, s.target))
    const ratio = toPixelFloat(div(dist, div(span, q(5))))
    const points = Math.max(0, Math.round(100 * (1 - ratio)))
    const ok = lte(dist, div(span, q(40)))
    onAttempt(ok, ok ? undefined : 'LANGT_ER_STORT', 'd5-tallinje')
    if (ok) {
      setHits((h) => h + 1)
      sfx.correct()
    } else sfx.hmm()
    setScore((x) => x + points)
    setFired({ dist, points })
  }

  const zoomLo = truncTo(s.target, 1)
  return (
    <div className="game ram">
      <Score items={[{ label: 'Skud', value: `${i + 1}/${shots.length}` }, { label: 'Point', value: score }, { label: 'Præcision', value: s.label }]} />
      <div className="ram-target">
        Ram <strong className="tabular">{formatQ(s.target)}</strong>
      </div>
      {!fired ? (
        <>
          <ZoomLine key={`p${i}`} min={s.min} max={s.max} pin={{ value: pin, onChange: setPin, resolution: s.res }} />
          <div className="response-actions">
            <span className="nl-readout tabular">{pin ? formatQ(pin) : 'Træk markøren eller tryk på linjen'}</span>
            <button type="button" className="btn btn-primary btn-lg" onClick={fire} disabled={!pin}>
              <Icon name="target" /> Skyd
            </button>
          </div>
        </>
      ) : (
        <div className="anim-fade">
          <ZoomLine
            key={`r${i}`}
            min={s.min}
            max={s.max}
            marks={[
              { value: s.target, tone: 'ok', label: formatQ(s.target) },
              { value: pin!, tone: 'b', label: `dit skud ${formatQ(pin!)}` },
            ]}
            zoomTo={{ min: zoomLo, max: add(zoomLo, dec(1, 1)) }}
          />
          <div className="ram-result">
            <strong>{fired.points >= 90 ? 'Plet!' : fired.points >= 60 ? 'Tæt på!' : 'Se, hvor tallet bor'}</strong>
            <span className="tabular">
              Afstand: {formatQ(fired.dist)} · +{fired.points} point
            </span>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              autoFocus
              onClick={() => {
                if (i + 1 >= shots.length) onFinish({ correct: hits, total: shots.length, text: `${score} point i alt.` })
                else {
                  setI(i + 1)
                  setPin(null)
                  setFired(null)
                }
              }}
            >
              Næste <Icon name="next" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
