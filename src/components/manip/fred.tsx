/** Manipulativer til decimaltal og brøker (verden 2). */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { formatInt, formatQ } from '../../core/format'
import { type Q, add, decimalPlaces, div, mul, q, sub, toPixelFloat, toUnits, cmp } from '../../core/q'
import type { Tone } from '../../generators/types'
import { Icon } from '../Icon'
import { useReducedMotion } from '../hooks'
import { TONE_COLOR, ToneShape } from './leo'

// ───────────── Fælles: maleflade til stang / kvadrat ─────────────

function usePaint(filled: boolean[], onChange?: (next: boolean[]) => void) {
  const mode = useRef<boolean | null>(null)
  const apply = (i: number): void => {
    if (!onChange || mode.current === null) return
    if (filled[i] === mode.current) return
    const next = filled.slice()
    next[i] = mode.current
    onChange(next)
  }
  const cellFrom = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y) as Element | null
    const c = el?.closest?.('[data-cell]')?.getAttribute('data-cell')
    return c == null ? null : Number(c)
  }
  return {
    onPointerDown: (e: React.PointerEvent): void => {
      if (!onChange) return
      const i = cellFrom(e.clientX, e.clientY)
      if (i === null) return
      e.preventDefault()
      ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
      mode.current = !filled[i]
      const next = filled.slice()
      next[i] = mode.current
      onChange(next)
    },
    onPointerMove: (e: React.PointerEvent): void => {
      if (mode.current === null) return
      const i = cellFrom(e.clientX, e.clientY)
      if (i !== null) apply(i)
    },
    onPointerUp: (): void => {
      mode.current = null
    },
    onPointerCancel: (): void => {
      mode.current = null
    },
  }
}

export function Bar10({ filled, cells, onChange, label }: { filled: number; cells?: boolean[]; onChange?: (c: boolean[]) => void; label?: string }) {
  const arr = cells ?? Array.from({ length: 10 }, (_, i) => i < filled)
  const paint = usePaint(arr, onChange)
  const W = 1000
  const cw = 96
  const n = arr.filter(Boolean).length
  return (
    <svg viewBox={`0 0 ${W} 150`} className={`viz viz-bar10${onChange ? ' paintable' : ''}`} {...paint} role="img" aria-label={label ?? `${n} af 10 dele farvet`}>
      <rect x="18" y="18" width={cw * 10 + 4} height="96" rx="8" fill="var(--surface)" stroke="var(--ink)" strokeWidth="4" />
      {arr.map((on, i) => (
        <g key={i} data-cell={i}>
          <rect x={20 + i * cw} y="20" width={cw} height="92" fill={on ? 'var(--accent)' : 'transparent'} stroke="var(--ink-2)" strokeWidth="2" />
          {on && <path d={`M${20 + i * cw + 10} 100l${cw - 20}-70`} stroke="#fff" strokeOpacity=".35" strokeWidth="6" />}
        </g>
      ))}
      <text x="20" y="144" fontSize="26" fill="var(--ink-2)" fontFamily="var(--font-tech)">0</text>
      <text x={20 + cw * 10} y="144" fontSize="26" fill="var(--ink-2)" textAnchor="end" fontFamily="var(--font-tech)">1 hel</text>
    </svg>
  )
}

export function Grid100({ filled, cells, onChange, showPercent, caption = true }: { filled: number; cells?: boolean[]; onChange?: (c: boolean[]) => void; showPercent?: boolean; caption?: boolean }) {
  const arr = cells ?? Array.from({ length: 100 }, (_, i) => i < filled)
  const paint = usePaint(arr, onChange)
  const n = arr.filter(Boolean).length
  const cs = 40
  return (
    <figure className="grid100">
      <svg viewBox={`0 0 ${cs * 10 + 8} ${cs * 10 + 8}`} className={`viz viz-grid100${onChange ? ' paintable' : ''}`} {...paint} role="img" aria-label={`Hundredekvadrat: ${n} af 100 felter farvet`}>
        <rect x="2" y="2" width={cs * 10 + 4} height={cs * 10 + 4} fill="var(--surface)" stroke="var(--ink)" strokeWidth="4" />
        {arr.map((on, i) => {
          const r = Math.floor(i / 10)
          const c = i % 10
          return <rect key={i} data-cell={i} x={4 + c * cs} y={4 + r * cs} width={cs} height={cs} fill={on ? 'var(--accent)' : 'transparent'} stroke="var(--line)" strokeWidth="1.5" />
        })}
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M4 ${4 + (i + 1) * cs}H${4 + cs * 10}`} stroke="var(--ink-2)" strokeWidth="2.5" pointerEvents="none" />
        ))}
      </svg>
      {caption && (
        <figcaption className="grid100-cap tabular">
          <span>{formatQ(q(n, 100))}</span>
          <span className="muted">=</span>
          <span>{n}/100</span>
          {showPercent && (
            <>
              <span className="muted">=</span>
              <span>{n} %</span>
            </>
          )}
        </figcaption>
      )}
    </figure>
  )
}

// ───────────── Zoom-tallinjen ─────────────

/**
 * Et "pænt" streg-mellemrum (1, 2 eller 5 gange en tierpotens), der går op i stykket og giver 5–12 streger –
 * helst tæt på 10. Fx 1–4 → 0,5 (ikke 0,3). Falder tilbage til en tiendedel af stykket.
 */
export function niceStep(min: Q, max: Q): Q {
  const span = sub(max, min)
  let best: { s: Q; score: number } | null = null
  for (let k = 3; k >= -5; k--) {
    for (const m of [5, 2, 1]) {
      const s = k >= 0 ? q(m * 10 ** k) : q(m, 10 ** -k)
      const count = div(span, s)
      const start = div(min, s)
      if (count.d !== 1 || start.d !== 1 || count.n < 5 || count.n > 12) continue
      const score = Math.abs(count.n - 10)
      if (!best || score < best.score) best = { s, score }
    }
  }
  return best ? best.s : div(span, q(10))
}

/** Små streger mellem de store: 5 for et 5-trin (0,5 → 0,1), 2 for et 2-trin, ellers 10. */
function minorParts(step: Q): number {
  const lead = step.n / step.d
  const digit = Number(lead.toExponential(0).charAt(0))
  return digit === 5 ? 5 : digit === 2 ? 2 : 10
}

interface View {
  min: Q
  max: Q
}

export function ZoomLine({
  min,
  max,
  marks = [],
  zoomTo,
  interactive = false,
  autoZoom = true,
  pin,
  maxDepth = 3,
}: {
  min: Q
  max: Q
  marks?: { value: Q; tone?: Tone; label?: string }[]
  zoomTo?: View
  interactive?: boolean
  autoZoom?: boolean
  pin?: { value: Q | null; onChange: (v: Q) => void; resolution: Q; snap?: Q; fractionLabels?: boolean; step?: Q; labelEvery?: number }
  maxDepth?: number
}) {
  const reduced = useReducedMotion()
  const [stack, setStack] = useState<View[]>([{ min, max }])
  const target = stack[stack.length - 1] as View
  const [fv, setFv] = useState<[number, number]>([toPixelFloat(min), toPixelFloat(max)])
  const fvRef = useRef(fv)
  fvRef.current = fv

  useEffect(() => {
    setStack([{ min, max }])
  }, [min.n, min.d, max.n, max.d]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!zoomTo || !autoZoom) return
    const id = window.setTimeout(() => setStack([{ min, max }, zoomTo]), reduced ? 0 : 900)
    return () => window.clearTimeout(id)
  }, [zoomTo?.min.n, zoomTo?.min.d, zoomTo?.max.n, zoomTo?.max.d, autoZoom]) // eslint-disable-line react-hooks/exhaustive-deps

  // glidende animation mellem visninger (kun pixels er floats)
  useEffect(() => {
    const to: [number, number] = [toPixelFloat(target.min), toPixelFloat(target.max)]
    if (reduced) {
      setFv(to)
      return
    }
    const from = fvRef.current
    const start = performance.now()
    const dur = 750
    let raf = 0
    // logaritmisk interpolation af bredden giver en jævn zoom
    const w0 = from[1] - from[0]
    const w1 = to[1] - to[0]
    const c0 = (from[0] + from[1]) / 2
    const c1 = (to[0] + to[1]) / 2
    const tick = (t: number): void => {
      const k = Math.min(1, (t - start) / dur)
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
      const w = w0 * Math.pow(w1 / w0, e)
      const c = c0 + (c1 - c0) * e
      setFv([c - w / 2, c + w / 2])
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target.min.n, target.min.d, target.max.n, target.max.d, reduced]) // eslint-disable-line react-hooks/exhaustive-deps

  const W = 1000
  const pad = 56
  const y = 120
  const [a, b] = fv
  const X = (v: number): number => pad + ((v - a) / (b - a)) * (W - 2 * pad)
  const step = pin?.step ?? niceStep(target.min, target.max)
  const stepF = toPixelFloat(step)
  const minor = div(step, q(minorParts(step)))
  const k0 = Math.floor((a - toPixelFloat(target.min)) / stepF) - 1
  const k1 = Math.ceil((b - toPixelFloat(target.min)) / stepF) + 1
  const ticks: Q[] = []
  // kun streger inden for det synlige stykke (resten ville alligevel blive klippet væk)
  const inClip = (v: number): boolean => X(v) >= pad - 30 && X(v) <= W - pad + 30
  for (let k = Math.max(k0, -200); k <= Math.min(k1, k0 + 400); k++) {
    const t = add(target.min, mul(step, q(k)))
    if (inClip(toPixelFloat(t))) ticks.push(t)
  }
  const pxPerStep = ((W - 2 * pad) * stepF) / (b - a)
  const labelEvery = pin?.labelEvery && pin.fractionLabels ? pin.labelEvery : pxPerStep >= 60 ? 1 : pxPerStep >= 28 ? 2 : 5
  const showMinor = !pin?.fractionLabels && pxPerStep / minorParts(step) >= 5
  const depth = stack.length - 1

  const fmt = (v: Q): string => {
    if (pin?.fractionLabels) {
      const d = pin.step ? pin.step.d : v.d
      const n = toPixelFloat(mul(v, q(d)))
      return Number.isInteger(n) ? (n % d === 0 ? String(n / d) : `${n}/${d}`) : formatQ(v)
    }
    return formatQ(v)
  }

  // etiketter over mærkerne: læg dem i flere højder, når de ellers ville ramme hinanden
  const labelLevel = new Map<number, number>()
  {
    const placed: { x: number; w: number; level: number }[] = []
    marks
      .map((m, i) => ({ i, v: toPixelFloat(m.value), w: (m.label?.length ?? 0) * 17 + 14 }))
      .filter((o) => o.v >= a - 1e-9 && o.v <= b + 1e-9 && marks[o.i]?.label)
      .sort((p1, p2) => p1.v - p2.v)
      .forEach((o) => {
        const x = X(o.v)
        let level = 0
        while (level < 2 && placed.some((p) => p.level === level && Math.abs(p.x - x) < (p.w + o.w) / 2)) level++
        placed.push({ x, w: o.w, level })
        labelLevel.set(o.i, level)
      })
  }
  const svgRef = useRef<SVGSVGElement>(null)
  const clipId = `zl-clip${useId().replace(/:/g, '')}`
  const valueAt = (clientX: number): Q | null => {
    const svg = svgRef.current
    if (!svg || !pin) return null
    const m = svg.getScreenCTM()
    if (!m) return null
    const pt = svg.createSVGPoint()
    pt.x = clientX
    pt.y = 0
    const p = pt.matrixTransform(m.inverse())
    const f = a + ((p.x - pad) / (W - 2 * pad)) * (b - a)
    const res = pin.snap ?? pin.resolution
    // runde til opløsningen med heltalsregning: n = round((f - min)/res)
    const steps = Math.round((f - toPixelFloat(target.min)) / toPixelFloat(res))
    let v = add(target.min, mul(res, q(steps)))
    if (cmp(v, target.min) < 0) v = target.min
    if (cmp(v, target.max) > 0) v = target.max
    return v
  }
  const dragging = useRef(false)

  const zoomInto = (lo: Q): void => {
    if (!interactive || depth >= maxDepth) return
    setStack((s) => [...s, { min: lo, max: add(lo, step) }])
  }

  return (
    <div className="zoomline">
      {interactive && (
        <div className="zoomline-tools">
          <span className="zoomline-range tabular">
            {formatQ(target.min)} – {formatQ(target.max)}
          </span>
          <button type="button" className="btn btn-soft btn-icon" onClick={() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s))} disabled={depth === 0} aria-label="Zoom ud">
            <Icon name="zoomOut" />
          </button>
          <span className="muted zoomline-hint">{depth < maxDepth ? 'Tryk på et stykke for at zoome ind' : 'Helt zoomet ind'}</span>
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} 210`}
        className={`viz viz-zoomline${pin ? ' pinnable' : ''}`}
        role="img"
        aria-label={`Tallinje fra ${formatQ(target.min)} til ${formatQ(target.max)}`}
        onPointerDown={
          pin
            ? (e) => {
                const v = valueAt(e.clientX)
                if (v) {
                  dragging.current = true
                  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
                  pin.onChange(v)
                }
              }
            : undefined
        }
        onPointerMove={
          pin
            ? (e) => {
                if (!dragging.current) return
                const v = valueAt(e.clientX)
                if (v) pin.onChange(v)
              }
            : undefined
        }
        onPointerUp={() => {
          dragging.current = false
        }}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={pad - 30} y="0" width={W - 2 * pad + 60} height="210" />
          </clipPath>
        </defs>
        <path d={`M${pad - 24} ${y}H${W - pad + 24}`} stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
        <g clipPath={`url(#${clipId})`}>
          {showMinor &&
            ticks.slice(0, -1).flatMap((t, i) =>
              Array.from({ length: minorParts(step) - 1 }, (_, j) => {
                const v = toPixelFloat(add(t, mul(minor, q(j + 1))))
                return inClip(v) ? <path key={`m${i}-${j}`} d={`M${X(v)} ${y - 7}V${y + 7}`} stroke="var(--ink-2)" strokeWidth="1.5" /> : null
              }),
            )}
          {ticks.map((t, i) => {
            const v = toPixelFloat(t)
            const kIdx = Math.round((v - toPixelFloat(target.min)) / stepF)
            const isEnd = cmp(t, target.min) === 0 || cmp(t, target.max) === 0
            const major = isEnd || kIdx % labelEvery === 0
            return (
              <g key={i}>
                <path d={`M${X(v)} ${y - (major ? 18 : 12)}V${y + (major ? 18 : 12)}`} stroke="var(--ink)" strokeWidth={major ? 3.5 : 2.5} />
                {major && (
                  <text x={X(v)} y={y + 52} textAnchor="middle" fontSize="27" fontWeight={isEnd ? 800 : 600} fill="var(--ink)" fontFamily="var(--font-tech)" className="tabular">
                    {fmt(t)}
                  </text>
                )}
              </g>
            )
          })}
          {interactive &&
            depth < maxDepth &&
            ticks.slice(0, -1).map((t, i) => {
              const v0 = toPixelFloat(t)
              const v1 = v0 + stepF
              if (cmp(t, target.min) < 0 || cmp(t, target.max) >= 0) return null
              return (
                <rect
                  key={`z${i}`}
                  x={X(v0)}
                  y={y - 40}
                  width={Math.max(0, X(v1) - X(v0))}
                  height={80}
                  fill="transparent"
                  className="zoom-seg"
                  onClick={() => zoomInto(t)}
                  role="button"
                  aria-label={`Zoom ind mellem ${formatQ(t)} og ${formatQ(add(t, step))}`}
                />
              )
            })}
          {marks.map((m, i) => {
            const v = toPixelFloat(m.value)
            const inView = v >= a - 1e-9 && v <= b + 1e-9
            if (!inView) return null
            const tone = m.tone ?? 'a'
            return (
              <g key={`mk${i}`} className="anim-fade">
                <ToneShape tone={tone} x={X(v)} y={y} r={13} />
                {m.label && (
                  <text x={X(v)} y={y - 34 - (labelLevel.get(i) ?? 0) * 30} textAnchor="middle" fontSize="28" fontWeight="800" fill={TONE_COLOR[tone]} fontFamily="var(--font-tech)">
                    {m.label}
                  </text>
                )}
              </g>
            )
          })}
          {pin?.value && (
            <g style={{ transform: `translate(${X(toPixelFloat(pin.value))}px, ${y}px)` }}>
              <path d="M0 0l-16-34h32z" fill="var(--warn)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
              <circle cx="0" cy="-44" r="18" fill="var(--warn)" stroke="var(--ink)" strokeWidth="3" />
            </g>
          )}
        </g>
        {/* pile ved mærker uden for visningen – nederst i hjørnet, så de ikke rammer tallene på linjen */}
        {(['left', 'right'] as const).map((side) => {
          const out = marks.filter((m) => {
            const v = toPixelFloat(m.value)
            return side === 'left' ? v < a - 1e-9 : v > b + 1e-9
          })
          if (!out.length) return null
          const left = side === 'left'
          const yy = y + 82
          return (
            <g key={side}>
              <path d={left ? `M${pad - 40} ${yy - 7}l16-10v20z` : `M${W - pad + 40} ${yy - 7}l-16-10v20z`} fill={TONE_COLOR[out[0]?.tone ?? 'a']} />
              <text x={left ? pad - 18 : W - pad + 18} y={yy} textAnchor={left ? 'start' : 'end'} fontSize="22" fontWeight="700" fontFamily="var(--font-tech)">
                {out.map((m, k) => (
                  <tspan key={k} fill={TONE_COLOR[m.tone ?? 'a']}>
                    {k ? '  ' : ''}
                    {m.label ?? formatQ(m.value)}
                  </tspan>
                ))}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// ───────────── Positionstavle ─────────────

const COLS_WHOLE = ['tusinder', 'hundreder', 'tiere', 'enere']
const COLS_FRAC = ['tiendedele', 'hundrededele', 'tusindedele']

export function PlaceValue({ value, wholeDigits, places, highlight }: { value: Q; wholeDigits: number; places: number; highlight?: number[] }) {
  const units = Math.abs(toUnits(value, places))
  const s = String(units).padStart(wholeDigits + places, '0')
  const digits = s.slice(-(wholeDigits + places)).split('')
  const heads = [...COLS_WHOLE.slice(4 - wholeDigits), ...COLS_FRAC.slice(0, places)]
  return (
    <div className="pv" role="img" aria-label={`Positionstavle: ${formatQ(value, { minDecimals: places })}`}>
      {heads.map((h, i) => (
        <div key={h} className={`pv-col${i === wholeDigits ? ' pv-after-comma' : ''}${highlight?.includes(i) ? ' pv-hl' : ''}${i >= wholeDigits ? ' pv-frac' : ''}`}>
          <div className="pv-head">{h}</div>
          <div className="pv-digit tabular">{digits[i]}</div>
        </div>
      ))}
    </div>
  )
}

/** Positionstavle med knapper og synlig veksling (kilometertæller-cifre). */
export function PlaceValueBuilder({
  units,
  onChange,
  wholeDigits,
  places,
  quick = true,
}: {
  units: number
  onChange: (u: number) => void
  wholeDigits: number
  places: number
  quick?: boolean
}) {
  const [exchange, setExchange] = useState<{ col: number; up: boolean; key: number } | null>(null)
  const maxUnits = 10 ** (wholeDigits + places) - 1
  const heads = [...COLS_WHOLE.slice(4 - wholeDigits), ...COLS_FRAC.slice(0, places)]
  const digits = String(units).padStart(wholeDigits + places, '0').slice(-(wholeDigits + places)).split('').map(Number)
  const change = (col: number, delta: number): void => {
    const pow = 10 ** (wholeDigits + places - 1 - col)
    const next = units + delta * pow
    if (next < 0 || next > maxUnits) return
    const d = digits[col] ?? 0
    if ((delta > 0 && d === 9) || (delta < 0 && d === 0)) setExchange({ col, up: delta > 0, key: Date.now() })
    onChange(next)
  }
  const value = q(units, 10 ** places)
  return (
    <div className="pvb">
      <div className="pv pv-interactive">
        {heads.map((h, i) => (
          <div key={h} className={`pv-col${i === wholeDigits ? ' pv-after-comma' : ''}${i >= wholeDigits ? ' pv-frac' : ''}`}>
            <div className="pv-head">{h}</div>
            <button type="button" className="btn btn-soft pv-btn" onClick={() => change(i, 1)} aria-label={`Én ${h.replace(/e$/, '')} mere`}>
              <Icon name="plus" />
            </button>
            <Odometer digit={digits[i] ?? 0} />
            <button type="button" className="btn btn-soft pv-btn" onClick={() => change(i, -1)} aria-label={`Én ${h.replace(/e$/, '')} mindre`}>
              <Icon name="minus" />
            </button>
          </div>
        ))}
        {exchange && <ExchangeBadge key={exchange.key} col={exchange.col} up={exchange.up} heads={heads} onDone={() => setExchange(null)} />}
      </div>
      <div className="pvb-value tabular" aria-live="polite">
        {formatQ(value, { minDecimals: places })}
      </div>
      {quick && (
        <div className="btn-row pvb-quick">
          {places >= 1 && (
            <button type="button" className="btn btn-soft" onClick={() => change(wholeDigits, 1)}>
              + 0,1
            </button>
          )}
          {places >= 2 && (
            <button type="button" className="btn btn-soft" onClick={() => change(wholeDigits + 1, 1)}>
              + 0,01
            </button>
          )}
          {places >= 1 && (
            <button type="button" className="btn btn-soft" onClick={() => change(wholeDigits, -1)}>
              − 0,1
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function Odometer({ digit }: { digit: number }) {
  return (
    <div className="odo" aria-hidden="true">
      <div className="odo-strip" style={{ transform: `translateY(-${digit * 10}%)` }}>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i}>{i}</span>
        ))}
      </div>
    </div>
  )
}

function ExchangeBadge({ col, up, heads, onDone }: { col: number; up: boolean; heads: string[]; onDone: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onDone, 2600)
    return () => window.clearTimeout(id)
  }, [onDone])
  const left = heads[col - 1]
  const here = heads[col]
  const text = up ? `10 ${here} veksles til 1 ${singular(left)}` : `1 ${singular(left)} veksles til 10 ${here}`
  return (
    <div className={`pv-exchange ${up ? 'up' : 'down'}`} style={{ ['--col' as string]: col }} role="status">
      <span className="pv-ex-chip">{up ? '10 → 1' : '1 → 10'}</span>
      <span>{text}</span>
    </div>
  )
}

function singular(h: string | undefined): string {
  if (!h) return 'hel'
  const m: Record<string, string> = { enere: 'hel', tiere: 'tier', hundreder: 'hundreder', tiendedele: 'tiendedel', hundrededele: 'hundrededel' }
  return m[h] ?? h
}

// ───────────── Penge (regnepenge) ─────────────

const DENOMS: { ore: number; label: string; kind: 'note' | 'gold' | 'silver' | 'copper' | 'tiny' }[] = [
  { ore: 10000, label: '100 kr.', kind: 'note' },
  { ore: 5000, label: '50 kr.', kind: 'note' },
  { ore: 2000, label: '20 kr.', kind: 'gold' },
  { ore: 1000, label: '10 kr.', kind: 'gold' },
  { ore: 500, label: '5 kr.', kind: 'silver' },
  { ore: 200, label: '2 kr.', kind: 'silver' },
  { ore: 100, label: '1 kr.', kind: 'silver' },
  { ore: 50, label: '50 øre', kind: 'copper' },
  { ore: 10, label: '10 øre', kind: 'tiny' },
  { ore: 1, label: '1 øre', kind: 'tiny' },
]

export function splitMoney(ore: number): { ore: number; label: string; kind: string }[] {
  const out: { ore: number; label: string; kind: string }[] = []
  let rest = ore
  for (const d of DENOMS) {
    while (rest >= d.ore) {
      out.push(d)
      rest -= d.ore
    }
  }
  return out
}

export function MoneyPiece({ ore, label, kind }: { ore: number; label: string; kind: string }) {
  if (kind === 'note')
    return (
      <span className={`money-note n${ore}`} aria-label={label} role="img">
        {label}
      </span>
    )
  return (
    <span className={`coin coin-${kind}`} aria-label={label} role="img">
      {label.replace(' kr.', '').replace(' øre', 'ø')}
    </span>
  )
}

export function Money({ ore, showTotal = true }: { ore: number; showTotal?: boolean }) {
  const pieces = splitMoney(ore)
  return (
    <figure className="money">
      <div className="money-pieces">
        {pieces.map((p, i) => (
          <MoneyPiece key={i} {...p} />
        ))}
      </div>
      {showTotal && (
        <figcaption className="tabular">
          {formatQ(q(ore, 100), { minDecimals: 2 })} kr. = {formatInt(ore)} øre
        </figcaption>
      )}
    </figure>
  )
}

// ───────────── Målebånd ─────────────

export function Tape({ cm, maxCm, caption = true }: { cm: number; maxCm: number; caption?: boolean }) {
  const W = 1000
  const pad = 30
  const X = (c: number): number => pad + (c / maxCm) * (W - 2 * pad)
  const showCm = maxCm <= 200
  return (
    <figure className="tape">
      <svg viewBox={`0 0 ${W} 150`} className="viz viz-tape" role="img" aria-label={caption ? `Målebånd: ${formatQ(q(cm, 100))} m = ${cm} cm` : 'Målebånd med en markering'}>
        <rect x={pad} y="30" width={W - 2 * pad} height="64" rx="6" fill="#ffd54f" stroke="#8a6d00" strokeWidth="3" />
        <rect x={pad} y="30" width={X(cm) - pad} height="64" rx="6" fill="var(--accent)" opacity=".55" className="tape-fill" />
        {Array.from({ length: maxCm + 1 }, (_, c) => {
          const isM = c % 100 === 0
          const isDm = c % 10 === 0
          if (!isDm && !showCm) return null
          return <path key={c} d={`M${X(c)} 30v${isM ? 52 : isDm ? 32 : 14}`} stroke="#3d3000" strokeWidth={isM ? 4 : isDm ? 2.5 : 1} />
        })}
        {Array.from({ length: maxCm / 100 + 1 }, (_, m) => (
          <text key={m} x={X(m * 100)} y="128" textAnchor="middle" fontSize="28" fontWeight="800" fill="var(--ink)" fontFamily="var(--font-tech)">
            {m} m
          </text>
        ))}
        <path d={`M${X(cm)} 18v86`} stroke="var(--ink)" strokeWidth="4" />
      </svg>
      {caption && (
        <figcaption className="tabular">
          {formatQ(q(cm, 100))} m = {cm} cm{cm % 10 === 0 ? ` = ${cm / 10} dm` : ''}
        </figcaption>
      )}
    </figure>
  )
}

// ───────────── Dobbelt-tallinje (brøk over, decimal under) ─────────────

export function DoubleLine({ max, denominator, marks, caption = true }: { max: number; denominator: number; marks: { value: Q; tone?: Tone }[]; caption?: boolean }) {
  const W = 1000
  const pad = 50
  const y = 120
  const X = (v: number): number => pad + (v / max) * (W - 2 * pad)
  const nFr = max * denominator
  const frLabelEvery = nFr <= 24 ? 1 : 2
  return (
    <svg viewBox={`0 0 ${W} 240`} className="viz viz-doubleline" role="img" aria-label={`Dobbelt-tallinje med ${denominator}-dele`}>
      <text x="8" y="30" fontSize="20" fill="var(--ink-2)" fontFamily="var(--font-tech)">brøk</text>
      <text x="8" y="232" fontSize="20" fill="var(--ink-2)" fontFamily="var(--font-tech)">decimaltal</text>
      <path d={`M${pad - 20} ${y}H${W - pad + 20}`} stroke="var(--ink)" strokeWidth="4" />
      {Array.from({ length: nFr + 1 }, (_, k) => {
        const v = k / denominator
        const whole = k % denominator === 0
        return (
          <g key={`f${k}`}>
            <path d={`M${X(v)} ${y - (whole ? 22 : 14)}V${y}`} stroke="var(--ink)" strokeWidth={whole ? 4 : 2.5} />
            {(k % frLabelEvery === 0 || whole) && (
              <text x={X(v)} y={y - 30} textAnchor="middle" fontSize={whole ? 28 : 22} fontWeight={whole ? 800 : 600} fill="var(--tone-a)" fontFamily="var(--font-tech)">
                {whole ? k / denominator : `${k}/${denominator}`}
              </text>
            )}
          </g>
        )
      })}
      {Array.from({ length: max * 10 + 1 }, (_, k) => {
        const whole = k % 10 === 0
        return (
          <g key={`d${k}`}>
            <path d={`M${X(k / 10)} ${y}V${y + (whole ? 22 : 14)}`} stroke="var(--ink)" strokeWidth={whole ? 4 : 2} />
            {(max <= 1 || whole || k % 5 === 0) && (
              <text x={X(k / 10)} y={y + 50} textAnchor="middle" fontSize={whole ? 28 : 22} fontWeight={whole ? 800 : 600} fill="var(--tone-b)" fontFamily="var(--font-tech)">
                {formatQ(q(k, 10))}
              </text>
            )}
          </g>
        )
      })}
      {marks.map((m, i) => (
        <g key={i} className="anim-pop" style={{ transformOrigin: `${X(toPixelFloat(m.value))}px ${y}px` }}>
          <ToneShape tone={m.tone ?? 'ok'} x={X(toPixelFloat(m.value))} y={y} r={14} />
          {caption && (
            <text x={X(toPixelFloat(m.value))} y={y + 84} textAnchor="middle" fontSize="24" fontWeight="800" fill={TONE_COLOR[m.tone ?? 'ok']} fontFamily="var(--font-tech)">
              {m.value.d === 1 ? m.value.n : `${m.value.n}/${m.value.d}`}
              {decimalPlaces(m.value) !== null ? ` = ${formatQ(m.value)}` : ''}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}

// ───────────── Brøkfigurer ─────────────

const UNEQUAL: Record<number, number[]> = {
  2: [1.5, 0.5],
  3: [1.6, 0.8, 0.6],
  4: [1.7, 0.8, 0.8, 0.7],
  5: [1.8, 0.8, 0.9, 0.8, 0.7],
  6: [1.9, 0.9, 0.8, 0.8, 0.8, 0.8],
  8: [2.2, 0.8, 0.8, 0.8, 0.9, 0.8, 0.9, 0.8],
}

function weights(d: number, unequal?: boolean): number[] {
  if (!unequal) return Array.from({ length: d }, () => 1)
  return UNEQUAL[d] ?? Array.from({ length: d }, (_, i) => (i === 0 ? 2 : 1))
}

export function FractionShape({ shape, n, d, unequal, whole = 1 }: { shape: 'pizza' | 'bar' | 'line'; n: number; d: number; unequal?: boolean; whole?: number }) {
  const label = `${n} af ${d} dele${unequal ? ' (ulige store)' : ''}`
  if (shape === 'pizza') {
    const w = weights(d, unequal)
    const tot = w.reduce((s, x) => s + x, 0)
    let ang = -90
    const R = 140
    const C = 150
    return (
      <svg viewBox="0 0 300 300" className="viz viz-pizza" role="img" aria-label={`Pizza: ${label}`}>
        <circle cx={C} cy={C} r={R + 6} fill="#e0a54a" />
        {w.map((wi, i) => {
          const a0 = (ang * Math.PI) / 180
          ang += (wi / tot) * 360
          const a1 = (ang * Math.PI) / 180
          const large = (wi / tot) * 360 > 180 ? 1 : 0
          const p = d === 1 ? `M${C} ${C - R}A${R} ${R} 0 1 1 ${C - 0.01} ${C - R}z` : `M${C} ${C}L${C + R * Math.cos(a0)} ${C + R * Math.sin(a0)}A${R} ${R} 0 ${large} 1 ${C + R * Math.cos(a1)} ${C + R * Math.sin(a1)}z`
          return <path key={i} d={p} fill={i < n ? 'var(--accent)' : '#ffe1a3'} stroke="var(--ink)" strokeWidth="3.5" strokeLinejoin="round" />
        })}
        {n > 0 && n < d && <circle cx={C} cy={C} r="5" fill="var(--ink)" />}
      </svg>
    )
  }
  if (shape === 'bar') {
    const w = weights(d, unequal)
    const tot = w.reduce((s, x) => s + x, 0)
    const W = 600
    const H = 110
    return (
      <svg viewBox={`0 0 ${W + 12} ${whole * (H + 16)}`} className="viz viz-bar" role="img" aria-label={`Chokoladebar: ${label}`}>
        {Array.from({ length: whole }, (_, wi) => {
          let x = 6
          return (
            <g key={wi} transform={`translate(0 ${wi * (H + 16) + 6})`}>
              {w.map((ww, i) => {
                const pw = (ww / tot) * W
                const idx = wi * d + i
                const el = <rect key={i} x={x} y={0} width={pw} height={H} rx="4" fill={idx < n ? '#7b4a2a' : '#e9d3bf'} stroke="var(--ink)" strokeWidth="3" />
                x += pw
                return el
              })}
            </g>
          )
        })}
      </svg>
    )
  }
  // tallinje
  const W = 1000
  const pad = 50
  const X = (v: number): number => pad + (v / whole) * (W - 2 * pad)
  return (
    <svg viewBox={`0 0 ${W} 170`} className="viz viz-frline" role="img" aria-label={`Tallinje: pil ved ${n}/${d}`}>
      <path d={`M${pad} 90H${W - pad}`} stroke="var(--ink)" strokeWidth="4" />
      {Array.from({ length: d * whole + 1 }, (_, k) => (
        <path key={k} d={`M${X(k / d)} ${k % d === 0 ? 70 : 78}V${k % d === 0 ? 110 : 102}`} stroke="var(--ink)" strokeWidth={k % d === 0 ? 4 : 2.5} />
      ))}
      {Array.from({ length: whole + 1 }, (_, k) => (
        <text key={k} x={X(k)} y="148" textAnchor="middle" fontSize="30" fontWeight="800" fill="var(--ink)" fontFamily="var(--font-tech)">
          {k}
        </text>
      ))}
      <path d={`M${X(n / d)} 20v52`} stroke="var(--accent)" strokeWidth="6" />
      <path d={`M${X(n / d) - 14} 56l14 18 14-18z`} fill="var(--accent)" />
    </svg>
  )
}

// ───────────── Brøkvæg ─────────────

export function FractionWall({
  rows,
  highlight = [],
  showDecimals,
  onToggle,
  halfLine,
}: {
  rows: number[]
  highlight?: { d: number; n: number; tone?: Tone }[]
  showDecimals?: boolean
  onToggle?: (d: number, i: number) => void
  halfLine?: boolean
}) {
  const W = 1000
  const H = 62
  const uniq = rows
  return (
    <svg viewBox={`0 0 ${W + 10} ${uniq.length * (H + 6) + 6}`} className="viz viz-wall" role="img" aria-label={`Brøkvæg: ${uniq.map((d) => `1/${d}`).join(', ')}`}>
      {uniq.map((d, r) => {
        const hl = highlight.find((h) => h.d === d)
        const pw = W / d
        return (
          <g key={`${d}-${r}`} transform={`translate(5 ${6 + r * (H + 6)})`}>
            {Array.from({ length: d }, (_, i) => {
              const on = hl ? i < hl.n : false
              const fill = on ? TONE_COLOR[hl?.tone ?? 'a'] : 'var(--surface-2)'
              const dec = decimalPlaces(q(1, d)) !== null ? formatQ(q(1, d)) : `≈${formatQ(roundQ(q(1, d)))}`
              return (
                <g key={i} onClick={onToggle ? () => onToggle(d, i) : undefined} style={{ cursor: onToggle ? 'pointer' : undefined }}>
                  <rect x={i * pw} y="0" width={pw} height={H} rx="4" fill={fill} stroke="var(--ink)" strokeWidth="2.5" />
                  {pw >= 60 && (
                    <text x={i * pw + pw / 2} y={showDecimals ? 28 : 40} textAnchor="middle" fontSize={pw >= 90 ? 24 : 18} fontWeight="700" fill={on ? '#fff' : 'var(--ink)'} fontFamily="var(--font-tech)">
                      {d === 1 ? '1' : `1/${d}`}
                    </text>
                  )}
                  {showDecimals && pw >= 60 && (
                    <text x={i * pw + pw / 2} y="52" textAnchor="middle" fontSize={pw >= 90 ? 18 : 14} fill={on ? '#fff' : 'var(--ink-2)'} fontFamily="var(--font-tech)">
                      {d === 1 ? '1' : dec}
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        )
      })}
      {halfLine && <path d={`M${5 + W / 2} 0V${uniq.length * (H + 6) + 6}`} stroke="var(--warn)" strokeWidth="4" strokeDasharray="10 6" pointerEvents="none" />}
    </svg>
  )
}

function roundQ(x: Q): Q {
  // 2 decimaler til "≈"-visning
  const u = Math.round(toPixelFloat(mul(x, q(100))))
  return q(u, 100)
}

// ───────────── Grupper (brøk af et antal) ─────────────

export function Groups({ total, groups, highlight }: { total: number; groups: number; highlight: number }) {
  const per = total / groups
  const cols = Math.min(groups, 6)
  const gw = 170
  const rows = Math.ceil(groups / cols)
  return (
    <svg viewBox={`0 0 ${cols * gw} ${rows * gw}`} className="viz viz-groups" role="img" aria-label={`${total} ting i ${groups} grupper, ${highlight} fremhævet`}>
      {Array.from({ length: groups }, (_, g) => {
        const cx = (g % cols) * gw + gw / 2
        const cy = Math.floor(g / cols) * gw + gw / 2
        const on = g < highlight
        return (
          <g key={g}>
            <circle cx={cx} cy={cy} r={gw / 2 - 8} fill={on ? 'var(--good-soft)' : 'transparent'} stroke={on ? 'var(--good)' : 'var(--line)'} strokeWidth={on ? 6 : 3} strokeDasharray={on ? undefined : '8 6'} />
            {Array.from({ length: per }, (_, i) => {
              const a = (i / per) * Math.PI * 2
              const rr = per === 1 ? 0 : gw / 4.2
              return <circle key={i} cx={cx + rr * Math.cos(a)} cy={cy + rr * Math.sin(a)} r="14" fill={on ? 'var(--good)' : 'var(--ink-2)'} />
            })}
          </g>
        )
      })}
    </svg>
  )
}

// ───────────── Komma under komma ─────────────

export function Aligned({ rows, places, op, result, wrongRows }: { rows: Q[]; places: number; op?: '+' | '−'; result?: Q; wrongRows?: string[] }) {
  const all = result ? [...rows, result] : rows
  const wholeLen = Math.max(...all.map((r) => String(Math.floor(Math.abs(toPixelFloat(r)))).length))
  const render = (v: Q, origPlaces: number) => {
    const [w = '', f = ''] = formatQ(v, { minDecimals: places }).replace(/\./g, '').split(',')
    const pad = wholeLen - w.length
    return (
      <>
        {Array.from({ length: pad }, (_, i) => (
          <span key={`p${i}`} className="al-cell" />
        ))}
        {w.split('').map((c, i) => (
          <span key={`w${i}`} className="al-cell">
            {c}
          </span>
        ))}
        <span className="al-cell al-comma">{places > 0 ? ',' : ''}</span>
        {f.split('').map((c, i) => (
          <span key={`f${i}`} className={`al-cell${i >= origPlaces ? ' al-pad' : ''}`}>
            {c}
          </span>
        ))}
      </>
    )
  }
  const pl = (v: Q): number => decimalPlaces(v) ?? places
  return (
    <div className="aligned-wrap">
      <div className="aligned tabular" role="img" aria-label={`Opstilling: ${rows.map((r) => formatQ(r)).join(op === '−' ? ' minus ' : ' og ')}${result ? ` = ${formatQ(result)}` : ''}`}>
        {rows.map((r, i) => (
          <div key={i} className="al-row">
            <span className="al-cell al-op">{i === rows.length - 1 && op ? op : ''}</span>
            {render(r, pl(r))}
          </div>
        ))}
        {result && (
          <div className="al-row al-result">
            <span className="al-cell al-op">=</span>
            {render(result, pl(result))}
          </div>
        )}
      </div>
      {wrongRows && (
        <div className="aligned-wrong">
          <div className="aligned-wrong-title">
            <Icon name="x" size={18} /> Ikke sådan (stillet op fra højre):
          </div>
          <pre className="tabular">{wrongRows.join('\n')}</pre>
        </div>
      )}
      {all.some((r) => pl(r) < places) && <div className="al-legend muted">Grå nuller er fyldt på – de ændrer ikke værdien.</div>}
    </div>
  )
}

export { useMemo }
