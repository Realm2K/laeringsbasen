/** Svar-skaller: valg, rækkefølge, tallinje, tal-input, farvning, byg og parring. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { parseNumber, formatQ } from '../core/format'
import type { MisconceptionId } from '../core/misconceptions'
import { type Q, abs, cmp, dec, div, eq, lte, mul, q, sub, decimalPlaces, toPixelFloat } from '../core/q'
import { talTilOrd } from '../core/talord'
import type { Choice, IconName as ObjName, Response, WorldId } from '../generators/types'
import { ObjIcon } from '../components/art'
import { Icon } from '../components/Icon'
import { Bar10, Grid100, PlaceValueBuilder, ZoomLine } from '../components/manip/fred'
import { HopLine, TenFrame } from '../components/manip/leo'
import { TensOnesBuilder } from '../components/manip/TensOnesBuilder'
import { Visual } from '../components/manip/Visual'
import { speak } from '../speech/speech'
import { sfx } from '../speech/sound'

export interface Submission {
  correct: boolean
  misconception?: MisconceptionId
  /** specifik feedback-tekst */
  feedback?: string
  /** "tæt på" (tallinje) */
  close?: boolean
  /** point (Frederiks tallinje) */
  points?: number
}

export interface ResponseProps<R extends Response> {
  response: R
  world: WorldId
  disabled: boolean
  /** id'er på valg der er prøvet og forkerte */
  excluded: string[]
  onSubmit: (s: Submission, choiceId?: string) => void
}

const SIGN_NAME: Record<string, string> = { '<': 'mindre end', '>': 'større end', '=': 'lig med' }

// ───────────── Valg ─────────────

export function ChoiceResponse({ response, world, disabled, excluded, onSubmit }: ResponseProps<Extract<Response, { kind: 'choice' }>>) {
  const leo = world === 'smaa-tal'
  const hasVisual = response.choices.some((c) => c.visual)
  const cols0 = response.columns ?? Math.min(response.choices.length, 4)
  // tre korte svar står pænest på én række (ellers står det tredje alene)
  const cols = cols0 === 2 && response.choices.length === 3 && !hasVisual ? 3 : cols0
  const longText = response.choices.some((c) => c.label.length > 40)
  return (
    <div
      className={`choices cols-${longText ? 1 : cols}${hasVisual ? ' with-visual' : ''}${response.signs ? ' signs' : ''}${longText ? ' long' : ''}`}
      role="group"
      aria-label="Svarmuligheder"
    >
      {response.choices.map((c: Choice, i) => {
        const off = excluded.includes(c.id)
        const name = response.signs ? SIGN_NAME[c.label] : c.label || c.speak || `Mulighed ${i + 1}`
        const say = leo && (c.speak || (c.label && /^\d+$/.test(c.label))) && !response.signs
        return (
          <div key={c.id} className={`choice-wrap${say ? ' has-say' : ''}${c.visual ? ' has-visual' : ''}${c.icon ? ' has-icon' : ''}`}>
            <button
              type="button"
              className={`choice${off ? ' tried' : ''}`}
              disabled={disabled || off}
              aria-label={c.visual && !c.label ? `Mulighed ${i + 1}${c.speak ? `: ${c.speak}` : ''}` : name}
              onClick={() => {
                sfx.tap()
                onSubmit({ correct: c.correct, misconception: c.misconception, feedback: c.feedback }, c.id)
              }}
            >
              {c.visual && (
                <span className="choice-visual">
                  <Visual spec={c.visual} />
                </span>
              )}
              {c.icon && (
                <span className={`choice-icon ${c.icon}`} aria-hidden="true">
                  <Icon name={c.icon === 'ja' ? 'check' : 'x'} size={44} strokeWidth={3.4} />
                </span>
              )}
              {c.label && <span className={`choice-label${response.signs ? ' sign' : ''}`}>{c.label}</span>}
              {off && (
                <span className="choice-tried" aria-hidden="true">
                  <Icon name="x" size={18} />
                </span>
              )}
            </button>
            {say && (
              <button
                type="button"
                className="choice-say"
                aria-label={`Hør: ${c.speak ?? talTilOrd(Number(c.label))}`}
                onClick={() => speak(c.speak ?? talTilOrd(Number(c.label)))}
              >
                <Icon name="speaker" size={20} />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ───────────── Rækkefølge ─────────────

export function OrderResponse({ response, world, disabled, onSubmit }: ResponseProps<Extract<Response, { kind: 'order' }>>) {
  const [placed, setPlaced] = useState<string[]>([])
  const leo = world === 'smaa-tal'
  const items = response.items
  const byId = (id: string) => items.find((i) => i.id === id)!
  const check = (): void => {
    const sorted = [...items].sort((a, b) => (response.direction === 'asc' ? cmp(a.value, b.value) : cmp(b.value, a.value))).map((i) => i.id)
    const ok = sorted.join() === placed.join()
    const mis = ok ? undefined : response.misorders?.find((m) => m.order.join() === placed.join())?.misconception
    onSubmit({ correct: ok, misconception: mis })
    if (!ok) setPlaced([])
  }
  const card = (id: string, inSlot: boolean) => {
    const it = byId(id)
    return (
      <button
        type="button"
        key={id}
        className={`order-card${inSlot ? ' in-slot' : ''}`}
        disabled={disabled}
        onClick={() => {
          sfx.tap()
          if (inSlot) setPlaced((p) => p.filter((x) => x !== id))
          else {
            setPlaced((p) => [...p, id])
            if (leo && it.speak) speak(it.speak)
          }
        }}
        aria-label={`${it.label || it.speak || ''}${inSlot ? ' – tryk for at tage tilbage' : ''}`}
      >
        {it.visual && (
          <span className="order-visual">
            <Visual spec={it.visual} />
          </span>
        )}
        {it.label && <span className="order-label">{it.label}</span>}
      </button>
    )
  }
  const remaining = items.filter((i) => !placed.includes(i.id))
  return (
    <div className="order">
      <div className="order-slots" aria-label="Din rækkefølge">
        <span className="order-end">{response.direction === 'asc' ? (leo ? 'mindst' : 'mindst') : 'størst'}</span>
        {items.map((_, i) => (
          <div key={i} className={`order-slot${placed[i] ? ' filled' : ''}`}>
            {placed[i] ? card(placed[i] as string, true) : <span className="slot-num">{i + 1}</span>}
          </div>
        ))}
        <span className="order-end">{response.direction === 'asc' ? 'størst' : 'mindst'}</span>
      </div>
      <div className="order-pool">{remaining.map((i) => card(i.id, false))}</div>
      <div className="response-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={check} disabled={disabled || placed.length !== items.length}>
          <Icon name="check" /> {leo ? '' : 'Tjek'}
          {leo && <span className="sr-only">Tjek</span>}
        </button>
      </div>
    </div>
  )
}

// ───────────── Tallinje ─────────────

export function NumberLineResponse({ response, disabled, onSubmit }: ResponseProps<Extract<Response, { kind: 'numberline' }>>) {
  const [v, setV] = useState<Q | null>(null)
  const leo = response.marker === 'frog'
  const check = (): void => {
    if (!v) return
    const d = abs(sub(v, response.target))
    const ok = lte(d, response.tolerance)
    const close = !ok && lte(d, response.closeTolerance)
    let mis: MisconceptionId | undefined
    if (!ok && !close) {
      if (leo) mis = 'TALLINJE_RETNING'
      else {
        const tenTimes = mul(response.target, q(10))
        if (lte(abs(sub(v, tenTimes)), response.closeTolerance)) mis = 'NUL_IGNORERES'
        else if (response.fractionLabels) mis = 'TÆLLER_NÆVNER_BYTTET'
        else mis = 'LANGT_ER_STORT'
      }
    }
    const span = sub(response.max, response.min)
    // point efter afstand: 100 for plet, faldende lineært ned til 0 ved 1/4 af linjen
    const ratio = toPixelFloat(div(d, div(span, q(4))))
    const points = Math.max(0, Math.round(100 * (1 - ratio)))
    onSubmit({ correct: ok || close, close, misconception: mis, points })
    if (!ok && !close) setV(null)
  }
  if (leo) {
    const min = toUnitsSafe(response.min)
    const max = toUnitsSafe(response.max)
    return (
      <div className="nl-response">
        <HopLine
          min={min}
          max={max}
          marks={[]}
          frogAt={v ? toUnitsSafe(v) : null}
          labelEvery={response.labelEvery}
          onTap={
            disabled
              ? undefined
              : (n) => {
                  setV(q(n))
                  sfx.hop()
                }
          }
        />
        <div className="response-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={check} disabled={disabled || !v} aria-label="Tjek">
            <Icon name="check" />
          </button>
        </div>
      </div>
    )
  }
  const resolution = response.snap ? response.step : dec(1, (decimalPlaces(response.step) ?? 0) + 1)
  return (
    <div className="nl-response">
      <ZoomLine
        min={response.min}
        max={response.max}
        pin={{ value: v, onChange: disabled ? () => undefined : setV, resolution, snap: response.snap ? response.step : undefined, fractionLabels: response.fractionLabels, step: response.fractionLabels ? response.step : undefined, labelEvery: response.labelEvery }}
      />
      <div className="response-actions">
        <span className="nl-readout tabular" aria-live="polite">
          {v ? (response.fractionLabels ? fracLabel(v, response.step) : formatQ(v)) : 'Træk eller tryk på linjen'}
        </span>
        <button type="button" className="btn btn-primary btn-lg" onClick={check} disabled={disabled || !v}>
          <Icon name="target" /> Placér
        </button>
      </div>
    </div>
  )
}

function fracLabel(v: Q, step: Q): string {
  const d = step.d
  const n = mul(v, q(d))
  return n.d === 1 ? (n.n % d === 0 ? String(n.n / d) : `${n.n}/${d}`) : formatQ(v)
}

function toUnitsSafe(x: Q): number {
  return x.d === 1 ? x.n : Math.round(x.n / x.d)
}

// ───────────── Tal-input med tastatur ─────────────

export function InputResponse({ response, disabled, onSubmit }: ResponseProps<Extract<Response, { kind: 'input' }>>) {
  const [text, setText] = useState('')
  const [warn, setWarn] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const submit = (): void => {
    const v = parseNumber(text)
    if (!v) {
      setWarn('Skriv et tal – fx 0,5')
      return
    }
    setWarn(null)
    const ok = eq(v, response.answer)
    const m = ok ? undefined : response.misconceptions.find((x) => eq(x.value, v))
    onSubmit({ correct: ok, misconception: m?.misconception, feedback: m?.feedback })
    if (!ok) setText('')
  }
  const press = (k: string): void => {
    sfx.tap()
    if (k === '⌫') setText((t) => t.slice(0, -1))
    else if (k === ',') setText((t) => (t.includes(',') ? t : t + ','))
    else setText((t) => (t.length < 9 ? t + k : t))
  }
  const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', ',', '0', '⌫']
  return (
    <div className="input-response">
      <div className="input-line">
        {response.prefix && <span className="input-affix">{response.prefix}</span>}
        <input
          ref={inputRef}
          className="answer-input tabular"
          value={text}
          inputMode="decimal"
          aria-label="Dit svar"
          disabled={disabled}
          onChange={(e) => setText(e.target.value.replace(/[^\d,.\-−]/g, '').replace('.', ','))}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="?"
        />
        {response.unit && <span className="input-affix">{response.unit}</span>}
      </div>
      {warn && (
        <div className="input-warn" role="status">
          {warn}
        </div>
      )}
      <div className="keypad" aria-label="Taltastatur">
        {keys.map((k) => (
          <button type="button" key={k} className="key" onClick={() => press(k)} disabled={disabled} aria-label={k === '⌫' ? 'Slet' : k === ',' ? 'Komma' : k}>
            {k}
          </button>
        ))}
      </div>
      <div className="response-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={submit} disabled={disabled || text === ''}>
          <Icon name="check" /> Tjek
        </button>
      </div>
    </div>
  )
}

// ───────────── Farv felter ─────────────

export function ShadeResponse({ response, world, disabled, onSubmit }: ResponseProps<Extract<Response, { kind: 'shade' }>>) {
  const size = response.grid === 'grid100' ? 100 : 10
  const [cells, setCells] = useState<boolean[]>(() => Array.from({ length: size }, () => false))
  const n = cells.filter(Boolean).length
  const leo = world === 'smaa-tal'
  const check = (): void => {
    const ok = n === response.target
    const m = ok ? undefined : response.misconceptions?.find((x) => x.value === n)
    onSubmit({ correct: ok, misconception: m?.misconception ?? (ok ? undefined : leo ? 'ET_FOR_MEGET' : undefined), feedback: m?.feedback })
  }
  const toggle = (i: number): void => {
    if (disabled) return
    setCells((c) => {
      const next = c.slice()
      next[i] = !next[i]
      return next
    })
    sfx.tap()
  }
  return (
    <div className="shade-response">
      {response.grid === 'tenframe' && <TenFrame count={0} filled={cells} onToggle={toggle} />}
      {response.grid === 'bar10' && <Bar10 filled={0} cells={cells} onChange={disabled ? undefined : setCells} />}
      {response.grid === 'grid100' && <Grid100 filled={0} cells={cells} onChange={disabled ? undefined : setCells} caption />}
      <div className="response-actions">
        {!leo && (
          <button type="button" className="btn btn-ghost" onClick={() => setCells(Array.from({ length: size }, () => false))} disabled={disabled}>
            Ryd
          </button>
        )}
        <button type="button" className="btn btn-primary btn-lg" onClick={check} disabled={disabled} aria-label="Tjek">
          <Icon name="check" /> {leo ? '' : 'Tjek'}
        </button>
      </div>
    </div>
  )
}

// ───────────── Byg ─────────────

export function BuildResponse({ response, world, disabled, onSubmit }: ResponseProps<Extract<Response, { kind: 'build' }>>) {
  const [t, setT] = useState(0)
  const [o, setO] = useState(0)
  const [units, setUnits] = useState(0)
  const leo = world === 'smaa-tal'
  const places = response.places ?? 2
  const check = (): void => {
    const value = response.board === 'tensones' ? q(t * 10 + o) : q(units, 10 ** places)
    const ok = eq(value, response.target)
    const m = ok ? undefined : response.misconceptions?.find((x) => eq(x.value, value))
    onSubmit({ correct: ok, misconception: m?.misconception, feedback: m?.feedback })
  }
  return (
    <div className="build-response">
      {response.board === 'tensones' ? (
        <TensOnesBuilder
          tens={t}
          ones={o}
          onChange={(a, b) => {
            if (disabled) return
            setT(a)
            setO(b)
          }}
        />
      ) : (
        <PlaceValueBuilder units={units} onChange={(u) => !disabled && setUnits(u)} wholeDigits={response.wholeDigits ?? 1} places={places} />
      )}
      <div className="response-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={check} disabled={disabled} aria-label={leo ? 'Færdig' : undefined}>
          <Icon name="check" /> {leo ? '' : 'Tjek'}
        </button>
      </div>
    </div>
  )
}

// ───────────── Parring (træk/tryk streger) ─────────────

export function PairingResponse({ response, disabled, onSubmit }: ResponseProps<Extract<Response, { kind: 'pairing' }>>) {
  const { a, b, iconA, iconB } = response
  const [pairs, setPairs] = useState<[number, number][]>([])
  const [sel, setSel] = useState<{ row: 'a' | 'b'; i: number } | null>(null)
  const [drag, setDrag] = useState<{ row: 'a' | 'b'; i: number; x: number; y: number } | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const done = pairs.length >= Math.min(a, b)
  const n = Math.max(a, b, 2)
  const cell = 104
  const W = n * cell + 20
  const yA = 60
  const yB = 250
  const H = yB + 60
  const X = (i: number): number => 10 + cell / 2 + i * cell
  const usedA = new Set(pairs.map((p) => p[0]))
  const usedB = new Set(pairs.map((p) => p[1]))

  useEffect(() => {
    if (done) speak(response.ask === 'flest' ? 'Hvem har flest? Tryk på rækken.' : 'Hvem har færrest? Tryk på rækken.')
  }, [done, response.ask])

  const link = (x: { row: 'a' | 'b'; i: number }, y: { row: 'a' | 'b'; i: number }): void => {
    if (x.row === y.row) return
    const ai = x.row === 'a' ? x.i : y.i
    const bi = x.row === 'b' ? x.i : y.i
    if (usedA.has(ai) || usedB.has(bi)) return
    setPairs((p) => [...p, [ai, bi]])
    sfx.tap()
  }
  const tapItem = (row: 'a' | 'b', i: number): void => {
    if (disabled || done) return
    if ((row === 'a' && usedA.has(i)) || (row === 'b' && usedB.has(i))) return
    if (sel && sel.row !== row) {
      link(sel, { row, i })
      setSel(null)
    } else setSel({ row, i })
  }
  const toSvg = (cx: number, cy: number): { x: number; y: number } => {
    const svg = svgRef.current
    const m = svg?.getScreenCTM()
    if (!svg || !m) return { x: 0, y: 0 }
    const pt = svg.createSVGPoint()
    pt.x = cx
    pt.y = cy
    const p = pt.matrixTransform(m.inverse())
    return { x: p.x, y: p.y }
  }
  const hit = (x: number, y: number): { row: 'a' | 'b'; i: number } | null => {
    const row = Math.abs(y - yA) < 62 ? 'a' : Math.abs(y - yB) < 62 ? 'b' : null
    if (!row) return null
    const i = Math.round((x - 10 - cell / 2) / cell)
    const count = row === 'a' ? a : b
    if (i < 0 || i >= count) return null
    return { row, i }
  }
  const bigA = response.bigA
  const item = (row: 'a' | 'b', i: number) => {
    const used = row === 'a' ? usedA.has(i) : usedB.has(i)
    const isSel = sel?.row === row && sel.i === i
    const big = row === 'a' && bigA
    return (
      <g
        key={`${row}${i}`}
        transform={`translate(${X(i)} ${row === 'a' ? yA : yB})`}
        onPointerDown={(e) => {
          if (disabled || done || used) return
          e.preventDefault()
          svgRef.current?.setPointerCapture?.(e.pointerId)
          const p = toSvg(e.clientX, e.clientY)
          setDrag({ row, i, x: p.x, y: p.y })
        }}
        style={{ cursor: used ? 'default' : 'pointer' }}
        role="button"
        tabIndex={used || done ? -1 : 0}
        aria-label={`${row === 'a' ? 'Øverst' : 'Nederst'} nummer ${i + 1}${used ? ', har en makker' : ''}`}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && tapItem(row, i)}
      >
        <circle r={big ? 52 : 46} fill={isSel ? 'var(--warn-soft)' : used ? 'var(--good-soft)' : 'transparent'} stroke={isSel ? 'var(--accent)' : used ? 'var(--good)' : 'transparent'} strokeWidth="4" />
        <ObjIcon name={(row === 'a' ? iconA : iconB) as ObjName} s={big ? 92 : 70} />
      </g>
    )
  }
  const answer = (row: 'a' | 'b'): void => {
    const right = response.ask === 'flest' ? (a > b ? 'a' : 'b') : a < b ? 'a' : 'b'
    const ok = row === right
    const bigRow = bigA ? 'a' : null
    onSubmit({ correct: ok, misconception: ok ? undefined : bigRow === row && response.ask === 'flest' ? 'STORE_TING' : 'FÆRREST_FLEST' })
  }
  const leftoverRow = a > b ? 'a' : 'b'
  return (
    <div className="pairing">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="viz viz-pairing"
        onPointerMove={(e) => {
          if (!drag) return
          const p = toSvg(e.clientX, e.clientY)
          setDrag({ ...drag, x: p.x, y: p.y })
        }}
        onPointerUp={(e) => {
          if (!drag) return
          const p = toSvg(e.clientX, e.clientY)
          const target = hit(p.x, p.y)
          const start = { x: X(drag.i), y: drag.row === 'a' ? yA : yB }
          if (Math.hypot(p.x - start.x, p.y - start.y) < 20) tapItem(drag.row, drag.i)
          else if (target) link(drag, target)
          setDrag(null)
        }}
        role="group"
        aria-label="Sæt tingene sammen i par"
      >
        {pairs.map(([ai, bi], k) => (
          <path key={k} d={`M${X(ai)} ${yA + 48}L${X(bi)} ${yB - 48}`} stroke="var(--tone-ok)" strokeWidth="7" strokeLinecap="round" className="anim-fade" />
        ))}
        {drag && <path d={`M${X(drag.i)} ${drag.row === 'a' ? yA : yB}L${drag.x} ${drag.y}`} stroke="var(--accent)" strokeWidth="6" strokeDasharray="10 8" strokeLinecap="round" />}
        {Array.from({ length: a }, (_, i) => item('a', i))}
        {Array.from({ length: b }, (_, i) => item('b', i))}
      </svg>
      {done ? (
        <div className="pair-answer anim-up">
          <span className="pair-q">
            <Icon name="speaker" size={22} /> {response.ask === 'flest' ? 'Hvem har flest?' : 'Hvem har færrest?'}
          </span>
          <div className="btn-row">
            <button type="button" className="btn btn-lg pair-btn" disabled={disabled} onClick={() => answer('a')} aria-label="Rækken øverst">
              <svg width="56" height="56" viewBox="0 0 100 100" aria-hidden="true">
                <ObjIcon name={iconA} x={50} y={50} s={90} />
              </svg>
              <Icon name="back" style={{ transform: 'rotate(90deg)' }} />
            </button>
            <button type="button" className="btn btn-lg pair-btn" disabled={disabled} onClick={() => answer('b')} aria-label="Rækken nederst">
              <svg width="56" height="56" viewBox="0 0 100 100" aria-hidden="true">
                <ObjIcon name={iconB} x={50} y={50} s={90} />
              </svg>
              <Icon name="back" style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
          {a !== b && <span className="sr-only">Der er nogle uden makker i rækken {leftoverRow === 'a' ? 'øverst' : 'nederst'}.</span>}
        </div>
      ) : (
        <div className="pair-hint muted">Tryk på én ting øverst og én nederst – eller træk en streg.</div>
      )}
    </div>
  )
}

export function ResponseView(props: ResponseProps<Response>) {
  const r = props.response
  switch (r.kind) {
    case 'choice':
      return <ChoiceResponse {...props} response={r} />
    case 'order':
      return <OrderResponse {...props} response={r} />
    case 'numberline':
      return <NumberLineResponse {...props} response={r} />
    case 'input':
      return <InputResponse {...props} response={r} />
    case 'shade':
      return <ShadeResponse {...props} response={r} />
    case 'build':
      return <BuildResponse {...props} response={r} />
    case 'pairing':
      return <PairingResponse {...props} response={r} />
  }
}

export { useMemo }
