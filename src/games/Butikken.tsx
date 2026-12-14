/** Spil: "Butikken" – budget, varer med decimalpriser, læg sammen og regn byttepenge ud. */
import { useMemo, useState } from 'react'
import { formatQ, parseNumber } from '../core/format'
import { type Q, add, cmp, dec, eq, sub, q, toUnits } from '../core/q'
import { createRng, hashSeed } from '../core/rng'
import { Icon } from '../components/Icon'
import { Aligned, Money } from '../components/manip/fred'
import type { GameProps } from '../screens/GameScreen'
import { Score } from './common'
import { sfx } from '../speech/sound'

const VARER = ['Sodavand', 'Chokoladebar', 'Æbler', 'Blyant', 'Tegneserie', 'Juice', 'Viskelæder', 'Kiks', 'Is', 'Klistermærker', 'Banan', 'Hæfte']
const TRIPS = 2

function makeShop(seed: number): { budget: Q; items: { name: string; price: Q }[] } {
  const rng = createRng(seed)
  const names = rng.shuffle(VARER).slice(0, 8)
  const items = names.map((name) => {
    const kr = rng.int(2, 24)
    const ore = rng.pick([0, 25, 50, 75, 95, 45, 5, 90, 15])
    return { name, price: dec(kr * 100 + ore, 2) }
  })
  return { budget: q(rng.pick([30, 40, 50])), items }
}

/** fejlsvar: hele + hele og øre + øre som "to hele tal" (uden veksling) */
function twoWholesSum(prices: Q[]): Q | null {
  let w = 0
  let o = 0
  for (const p of prices) {
    const u = toUnits(p, 2)
    w += Math.floor(u / 100)
    o += u % 100
  }
  if (o < 100) return null
  return dec(w * 10 ** String(o).length + o, String(o).length)
}

export default function Butikken({ onAttempt, onFinish }: GameProps) {
  const [trip, setTrip] = useState(0)
  const shop = useMemo(() => makeShop(hashSeed('shop', Date.now(), trip)), [trip])
  const [basket, setBasket] = useState<number[]>([])
  const [phase, setPhase] = useState<'shop' | 'total' | 'change' | 'done'>('shop')
  const [text, setText] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [good, setGood] = useState(0)
  const [total, setTotal] = useState(0)
  const [showSetup, setShowSetup] = useState(false)
  const prices = basket.map((i) => shop.items[i]!.price)
  const sum = prices.reduce((s, p) => add(s, p), q(0))
  const change = sub(shop.budget, sum)

  const check = (expected: Q, kind: 'total' | 'change'): void => {
    const v = parseNumber(text)
    if (!v) {
      setMsg('Skriv et beløb, fx 12,50')
      return
    }
    const ok = eq(v, expected)
    setTotal((t) => t + 1)
    let mis: 'TO_HELE_TAL' | 'HØJREJUSTERET' | undefined
    if (!ok && kind === 'total') {
      const tw = twoWholesSum(prices)
      if (tw && eq(tw, v)) mis = 'TO_HELE_TAL'
    }
    onAttempt(ok, ok ? undefined : mis ?? 'HØJREJUSTERET', 'd6-plusminus')
    if (ok) {
      setGood((g) => g + 1)
      sfx.correct()
      setMsg(null)
      setText('')
      setShowSetup(false)
      setPhase(kind === 'total' ? 'change' : 'done')
    } else {
      sfx.hmm()
      setMsg(mis === 'TO_HELE_TAL' ? 'Øre over 100 skal veksles til kroner. Prøv med "Vis opstilling".' : 'Ikke helt. Stil komma under komma – tryk "Vis opstilling".')
      setText('')
    }
  }

  return (
    <div className="game shop">
      <Score items={[{ label: 'Tur', value: `${trip + 1}/${TRIPS}` }, { label: 'Budget', value: `${formatQ(shop.budget, { minDecimals: 2 })} kr.` }]} />
      {phase === 'shop' && (
        <>
          <p className="shop-goal">
            Køb mindst 3 ting for så mange penge som muligt – men højst <strong>{formatQ(shop.budget, { minDecimals: 2 })} kr.</strong> Summen ser du ikke – den regner du selv ud ved kassen.
          </p>
          <div className="shop-items">
            {shop.items.map((it, i) => {
              const inB = basket.includes(i)
              return (
                <button type="button" key={it.name} className={`shop-item${inB ? ' in' : ''}`} onClick={() => setBasket((b) => (inB ? b.filter((x) => x !== i) : [...b, i]))} aria-pressed={inB}>
                  <span className="shop-name">{it.name}</span>
                  <span className="shop-price tabular">{formatQ(it.price, { minDecimals: 2 })} kr.</span>
                  {inB && <Icon name="check" size={18} />}
                </button>
              )
            })}
          </div>
          <div className="response-actions">
            <span className="muted">
              <Icon name="cart" size={18} /> {basket.length} varer i kurven
            </span>
            <button type="button" className="btn btn-primary btn-lg" disabled={basket.length < 3} onClick={() => setPhase('total')}>
              Til kassen <Icon name="next" />
            </button>
          </div>
        </>
      )}
      {(phase === 'total' || phase === 'change') && (
        <div className="shop-calc">
          <ul className="receipt tabular">
            {basket.map((i) => (
              <li key={i}>
                <span>{shop.items[i]!.name}</span>
                <span>{formatQ(shop.items[i]!.price, { minDecimals: 2 })} kr.</span>
              </li>
            ))}
            {phase === 'change' && (
              <li className="receipt-total">
                <span>I alt</span>
                <span>{formatQ(sum, { minDecimals: 2 })} kr.</span>
              </li>
            )}
          </ul>
          <div className="shop-q">
            <strong>{phase === 'total' ? 'Hvad koster det i alt?' : `Du betaler med ${formatQ(shop.budget, { minDecimals: 2 })} kr. Hvor mange byttepenge får du?`}</strong>
            {phase === 'change' && cmp(sum, shop.budget) > 0 && <p className="muted">Ups – det er over budget! Så mangler du penge. Skriv 0.</p>}
            <div className="input-line">
              <input className="answer-input tabular" inputMode="decimal" value={text} onChange={(e) => setText(e.target.value.replace('.', ','))} aria-label="Beløb i kroner" placeholder="0,00" onKeyDown={(e) => e.key === 'Enter' && check(phase === 'total' ? sum : cmp(change, q(0)) < 0 ? q(0) : change, phase)} />
              <span className="input-affix">kr.</span>
            </div>
            {msg && (
              <p className="input-warn" role="status">
                {msg}
              </p>
            )}
            <div className="btn-row">
              <button type="button" className="btn btn-soft" onClick={() => setShowSetup((v) => !v)}>
                <Icon name="eye" /> {showSetup ? 'Skjul opstilling' : 'Vis opstilling'}
              </button>
              <button type="button" className="btn btn-primary btn-lg" onClick={() => check(phase === 'total' ? sum : cmp(change, q(0)) < 0 ? q(0) : change, phase)} disabled={!text}>
                <Icon name="check" /> Tjek
              </button>
            </div>
            {showSetup && (phase === 'total' ? <Aligned rows={prices} places={2} op="+" /> : <Aligned rows={[shop.budget, sum]} places={2} op="−" />)}
          </div>
        </div>
      )}
      {phase === 'done' && (
        <div className="shop-done anim-pop card">
          <h2>Handlet!</h2>
          <p className="tabular">
            Du brugte {formatQ(sum, { minDecimals: 2 })} kr. og fik {formatQ(cmp(change, q(0)) < 0 ? q(0) : change, { minDecimals: 2 })} kr. tilbage.
          </p>
          <Money ore={Math.max(0, toUnits(change, 2))} />
          <button
            type="button"
            className="btn btn-primary btn-lg"
            autoFocus
            onClick={() => {
              if (trip + 1 >= TRIPS) onFinish({ correct: good, total: Math.max(1, total), text: `Du handlede ${TRIPS} gange.` })
              else {
                setTrip(trip + 1)
                setBasket([])
                setPhase('shop')
              }
            }}
          >
            Videre <Icon name="next" />
          </button>
        </div>
      )}
    </div>
  )
}
