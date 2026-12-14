/** Manipulativer til verden 1. Alle er SVG og skalerer til containeren. */
import { useEffect, useMemo, useState } from 'react'
import { createRng } from '../../core/rng'
import { talTilOrd } from '../../core/talord'
import type { IconName, Tone } from '../../generators/types'
import { Frog, ObjIcon } from '../art'
import { useReducedMotion } from '../hooks'

export const TONE_COLOR: Record<Tone, string> = {
  a: 'var(--tone-a)',
  b: 'var(--tone-b)',
  c: 'var(--tone-c)',
  ok: 'var(--tone-ok)',
}

/** Form pr. tone, så information aldrig kun bæres af farve */
export function ToneShape({ tone, x, y, r = 12 }: { tone: Tone; x: number; y: number; r?: number }) {
  const fill = TONE_COLOR[tone]
  switch (tone) {
    case 'a':
      return <circle cx={x} cy={y} r={r} fill={fill} stroke="#fff" strokeWidth="3" />
    case 'b':
      return <rect x={x - r} y={y - r} width={r * 2} height={r * 2} rx="3" transform={`rotate(45 ${x} ${y})`} fill={fill} stroke="#fff" strokeWidth="3" />
    case 'c':
      return <path d={`M${x} ${y - r * 1.2}L${x + r * 1.1} ${y + r * 0.8}H${x - r * 1.1}z`} fill={fill} stroke="#fff" strokeWidth="3" />
    case 'ok':
      return (
        <g>
          <circle cx={x} cy={y} r={r + 2} fill={fill} stroke="#fff" strokeWidth="3" />
          <path d={`M${x - r * 0.5} ${y}l${r * 0.35} ${r * 0.4} ${r * 0.65}-${r * 0.8}`} stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      )
  }
}

// ───────────── Ting ─────────────

export function Objects({ count, icon, big, spread, label }: { count: number; icon: IconName; big?: boolean; spread?: boolean; label?: string }) {
  const cell = big ? 92 : 64
  const size = big ? 84 : 52
  const cols = Math.min(5, Math.max(1, count))
  const rows = Math.max(1, Math.ceil(count / 5))
  const w = spread ? Math.max(cols, 5) * cell * 1.15 : cols * cell
  const h = spread ? Math.max(rows, 2) * cell * 1.1 : rows * cell
  const pos = useMemo(() => {
    if (!spread) return Array.from({ length: count }, (_, i) => ({ x: (i % 5) * cell + cell / 2, y: Math.floor(i / 5) * cell + cell / 2 }))
    // spredt: forudsigelig "tilfældig" placering uden overlap
    const rng = createRng(count * 977 + (big ? 13 : 0))
    const out: { x: number; y: number }[] = []
    for (let i = 0; i < count; i++) {
      let p = { x: 0, y: 0 }
      for (let t = 0; t < 60; t++) {
        p = { x: size / 2 + rng.int(0, Math.floor(w - size)), y: size / 2 + rng.int(0, Math.floor(h - size)) }
        if (out.every((o) => Math.hypot(o.x - p.x, o.y - p.y) > size * 0.95)) break
      }
      out.push(p)
    }
    return out
  }, [count, spread, big, cell, size, w, h])
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="viz viz-objects" role="img" aria-label={label ?? `${count} ting`}>
      {count === 0 && <text x={w / 2} y={h / 2 + 8} textAnchor="middle" fontSize="24" fill="var(--ink-2)">ingen</text>}
      {pos.map((p, i) => (
        <ObjIcon key={i} name={icon} x={p.x} y={p.y} s={size} />
      ))}
    </svg>
  )
}

// ───────────── Tierramme ─────────────

export function TenFrame({ count, onToggle, filled }: { count: number; onToggle?: (i: number) => void; filled?: boolean[] }) {
  const cs = 70
  const cells = Array.from({ length: 10 }, (_, i) => (filled ? !!filled[i] : i < count))
  return (
    <svg viewBox={`0 0 ${cs * 5 + 12} ${cs * 2 + 12}`} className="viz viz-tenframe" role="img" aria-label={`Tierramme med ${cells.filter(Boolean).length} prikker`}>
      <rect x="2" y="2" width={cs * 5 + 8} height={cs * 2 + 8} rx="14" fill="var(--surface)" stroke="var(--ink)" strokeWidth="4" />
      {cells.map((on, i) => {
        const x = 6 + (i % 5) * cs
        const y = 6 + Math.floor(i / 5) * cs
        return (
          <g
            key={i}
            onPointerDown={onToggle ? (e) => { e.preventDefault(); onToggle(i) } : undefined}
            style={{ cursor: onToggle ? 'pointer' : undefined }}
            data-cell={i}
          >
            <rect x={x} y={y} width={cs} height={cs} fill="transparent" stroke="var(--ink)" strokeWidth="2" />
            {on && <circle cx={x + cs / 2} cy={y + cs / 2} r={cs * 0.34} fill="var(--accent)" className="anim-pop" style={{ transformOrigin: `${x + cs / 2}px ${y + cs / 2}px` }} />}
          </g>
        )
      })}
    </svg>
  )
}

// ───────────── Prikmønstre (som terninger, op til 10) ─────────────

const DICE: Record<number, [number, number][]> = {
  0: [],
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
}

export function Dots({ count }: { count: number }) {
  const groups = count <= 6 ? [count] : [5, count - 5]
  const box = 120
  return (
    <svg viewBox={`0 0 ${groups.length * (box + 16)} ${box + 8}`} className="viz viz-dots" role="img" aria-label={`${count} prikker`}>
      {groups.map((g, gi) => (
        <g key={gi} transform={`translate(${gi * (box + 16) + 4} 4)`}>
          <rect width={box} height={box} rx="20" fill="var(--surface)" stroke="var(--ink)" strokeWidth="3" />
          {(DICE[g] ?? []).map(([cx, cy], i) => (
            <circle key={i} cx={24 + cx * 36} cy={24 + cy * 36} r="13" fill="var(--hint)" />
          ))}
        </g>
      ))}
    </svg>
  )
}

// ───────────── Klodstårne ─────────────

export function Towers({ values, labels, highlight }: { values: number[]; labels?: boolean; highlight?: number }) {
  const u = 30
  const gap = 34
  const maxV = Math.max(10, ...values)
  const w = values.length * (u + gap) + gap
  const h = maxV * u + 70
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="viz viz-towers" role="img" aria-label={`Tårne: ${values.join(', ')}`}>
      <path d={`M4 ${maxV * u + 12}H${w - 4}`} stroke="var(--line)" strokeWidth="4" strokeLinecap="round" />
      {values.map((v, i) => {
        const x = gap + i * (u + gap)
        const hl = highlight === v
        return (
          <g key={i}>
            {Array.from({ length: v }, (_, k) => (
              <rect
                key={k}
                x={x}
                y={maxV * u + 10 - (k + 1) * u}
                width={u}
                height={u - 2}
                rx="5"
                fill="var(--ones)"
                stroke="var(--ones-dark)"
                strokeWidth="2"
                className="tower-block"
                style={{ animationDelay: `${k * 40}ms` }}
              />
            ))}
            {hl && <rect x={x - 6} y={maxV * u + 4 - v * u} width={u + 12} height={v * u + 12} rx="9" fill="none" stroke="var(--tone-ok)" strokeWidth="4" strokeDasharray="8 5" />}
            {labels && (
              <text x={x + u / 2} y={maxV * u + 52} textAnchor="middle" fontSize="34" fontWeight="900" fill="var(--ink)" fontFamily="var(--font-display)">
                {v}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

// ───────────── Tiere og enere (statisk) ─────────────

export function TensOnesPic({ value, focus, caption }: { value: number; focus?: 'tens' | 'ones'; caption?: string }) {
  const t = Math.floor(value / 10)
  const e = value % 10
  const bw = 22
  const cs = 20
  const gapT = 8
  const tensW = t * (bw + gapT)
  const onesCols = e > 5 ? 2 : e > 0 ? 1 : 0
  const w = Math.max(60, tensW + (onesCols ? 18 + onesCols * (cs + 6) : 0) + 8)
  const h = 10 * cs + 16
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="viz viz-tensones" role="img" aria-label={`${talTilOrd(t)} tiere og ${talTilOrd(e)} enere`}>
      <g opacity={focus === 'ones' ? 0.35 : 1}>
        {Array.from({ length: t }, (_, i) => (
          <g key={i} transform={`translate(${4 + i * (bw + gapT)} 6)`}>
            <rect width={bw} height={10 * cs} rx="5" fill="var(--tens)" stroke="var(--tens-dark)" strokeWidth="2" />
            {Array.from({ length: 9 }, (_, k) => (
              <path key={k} d={`M3 ${(k + 1) * cs}H${bw - 3}`} stroke="#ffffff" strokeOpacity=".55" strokeWidth="1.5" />
            ))}
          </g>
        ))}
      </g>
      <g opacity={focus === 'tens' ? 0.35 : 1} transform={`translate(${4 + tensW + (t ? 14 : 0)} 6)`}>
        {Array.from({ length: e }, (_, i) => {
          const col = Math.floor(i / 5)
          const row = i % 5
          return <rect key={i} x={col * (cs + 6)} y={10 * cs - (row + 1) * (cs + 4) + 4} width={cs} height={cs} rx="4" fill="var(--ones)" stroke="var(--ones-dark)" strokeWidth="2" />
        })}
      </g>
      {caption && <title>{caption}</title>}
    </svg>
  )
}

// ───────────── Talkort ─────────────

export function Numeral({ value, colorDigits, tone }: { value: number; colorDigits?: boolean; tone?: Tone }) {
  const s = String(value)
  const two = s.length === 2 && colorDigits
  return (
    <div className={`numeral${tone ? ` tone-${tone}` : ''}`} aria-label={`${value}`} role="img">
      {two ? (
        <>
          <span className="digit tens-digit">{s[0]}</span>
          <span className="digit ones-digit">{s[1]}</span>
        </>
      ) : (
        <span className="digit">{s}</span>
      )}
    </div>
  )
}

// ───────────── Hoppende tallinje ─────────────

export function HopLine({
  min,
  max,
  marks,
  hop,
  onTap,
  frogAt,
  labelEvery,
}: {
  min: number
  max: number
  marks: { value: number; tone?: Tone; label?: string }[]
  hop?: { from: number; to: number }
  onTap?: (value: number) => void
  frogAt?: number | null
  labelEvery?: number
}) {
  const reduced = useReducedMotion()
  const W = 1000
  const pad = 46
  const y = 150
  const span = max - min
  const X = (v: number): number => pad + ((v - min) / span) * (W - 2 * pad)
  const le = labelEvery ?? (span <= 20 ? 1 : 5)
  const [step, setStep] = useState(hop ? (reduced ? Math.abs(hop.to - hop.from) : 0) : 0)
  const nHops = hop ? Math.abs(hop.to - hop.from) : 0
  const dir = hop && hop.to < hop.from ? -1 : 1
  const singleArc = nHops > 20
  useEffect(() => {
    if (!hop || reduced) return
    setStep(0)
    const total = singleArc ? 1 : nHops
    let i = 0
    const id = window.setInterval(() => {
      i++
      setStep(i)
      if (i >= total) window.clearInterval(id)
    }, singleArc ? 600 : Math.max(180, Math.min(420, 3000 / Math.max(1, total))))
    return () => window.clearInterval(id)
  }, [hop?.from, hop?.to, reduced, singleArc, nHops, hop])
  const frogVal = hop ? (singleArc ? (step >= 1 ? hop.to : hop.from) : hop.from + dir * Math.min(step, nHops)) : frogAt
  const handle = (e: React.PointerEvent<SVGSVGElement>): void => {
    if (!onTap) return
    const svg = e.currentTarget
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const m = svg.getScreenCTM()
    if (!m) return
    const p = pt.matrixTransform(m.inverse())
    const v = Math.round(min + ((p.x - pad) / (W - 2 * pad)) * span)
    onTap(Math.max(min, Math.min(max, v)))
  }
  return (
    <svg viewBox={`0 0 ${W} 230`} className={`viz viz-hopline${onTap ? ' tappable' : ''}`} onPointerDown={handle} role="img" aria-label={`Tallinje fra ${min} til ${max}`}>
      <path d={`M${pad - 20} ${y}H${W - pad + 20}`} stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
      <path d={`M${W - pad + 12} ${y - 10}l14 10-14 10`} stroke="var(--ink)" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {Array.from({ length: span + 1 }, (_, i) => {
        const v = min + i
        const big = v % 5 === 0
        return (
          <g key={v}>
            <path d={`M${X(v)} ${y - (big ? 16 : 10)}V${y + (big ? 16 : 10)}`} stroke="var(--ink)" strokeWidth={big ? 4 : 3} />
            {v % le === 0 && (
              <text x={X(v)} y={y + 50} textAnchor="middle" fontSize={span > 12 ? 26 : 34} fontWeight="800" fill="var(--ink)" fontFamily="var(--font-display)">
                {v}
              </text>
            )}
          </g>
        )
      })}
      {/* hop-buer */}
      {hop &&
        !singleArc &&
        Array.from({ length: Math.min(step, nHops) }, (_, i) => {
          const a = X(hop.from + dir * i)
          const b = X(hop.from + dir * (i + 1))
          return <path key={i} d={`M${a} ${y - 8}Q${(a + b) / 2} ${y - 70} ${b} ${y - 8}`} stroke="var(--tone-ok)" strokeWidth="4" fill="none" strokeDasharray="7 6" />
        })}
      {hop && singleArc && step >= 1 && <path d={`M${X(hop.from)} ${y - 8}Q${(X(hop.from) + X(hop.to)) / 2} ${y - 130} ${X(hop.to)} ${y - 8}`} stroke="var(--tone-ok)" strokeWidth="4" fill="none" strokeDasharray="7 6" />}
      {marks.map((m, i) => (
        <g key={i}>
          <ToneShape tone={m.tone ?? 'a'} x={X(m.value)} y={y} r={14} />
          {m.label && (
            <text x={X(m.value)} y={y - 30} textAnchor="middle" fontSize="30" fontWeight="900" fill={TONE_COLOR[m.tone ?? 'a']}>
              {m.label}
            </text>
          )}
        </g>
      ))}
      {frogVal !== undefined && frogVal !== null && (
        <g style={{ transform: `translate(${X(frogVal) - 30}px, ${y - 92}px)`, transition: reduced ? undefined : 'transform 260ms var(--ease-bounce)' }}>
          <Frog size={60} />
        </g>
      )}
      {hop && step > 0 && !singleArc && nHops <= 20 && (
        <text x={X(hop.from + dir * Math.min(step, nHops))} y={y - 100} textAnchor="middle" fontSize="22" fontWeight="800" fill="var(--tone-ok)">
          {Math.min(step, nHops)} hop
        </text>
      )}
    </svg>
  )
}

// ───────────── Vippe ─────────────

export function Seesaw({ left, right, showNumbers = true, sign }: { left: number; right: number; showNumbers?: boolean; sign?: '<' | '>' | '=' }) {
  const reduced = useReducedMotion()
  const diff = right - left
  const target = diff === 0 ? 0 : Math.sign(diff) * Math.min(13, 5 + Math.log2(Math.abs(diff) + 1) * 2.5)
  const [angle, setAngle] = useState(reduced ? target : 0)
  useEffect(() => {
    if (reduced) {
      setAngle(target)
      return
    }
    setAngle(0)
    const id = window.setTimeout(() => setAngle(target), 250)
    return () => window.clearTimeout(id)
  }, [target, reduced])
  const W = 640
  const cx = W / 2
  const py = 220
  const plank = 500
  const stack = (n: number, x: number) => {
    // ≤ 20: klodser i stak; > 20: tiere og enere
    if (n <= 20) {
      const cs = n > 10 ? 14 : 20
      const cols = n > 10 ? 2 : 1
      return Array.from({ length: n }, (_, i) => {
        const col = cols === 2 ? Math.floor(i / 10) : 0
        const row = cols === 2 ? i % 10 : i
        return <rect key={i} x={x - (cols * (cs + 2)) / 2 + col * (cs + 2)} y={-cs - row * (cs + 1) - 6} width={cs} height={cs} rx="3" fill="var(--ones)" stroke="var(--ones-dark)" strokeWidth="1.5" />
      })
    }
    const t = Math.floor(n / 10)
    const e = n % 10
    return (
      <g>
        {Array.from({ length: t }, (_, i) => (
          <rect key={i} x={x - (t * 11 + (e ? 16 : 0)) / 2 + i * 11} y={-106} width={9} height={100} rx="2" fill="var(--tens)" />
        ))}
        {Array.from({ length: e }, (_, i) => (
          <rect key={`e${i}`} x={x - (t * 11 + 16) / 2 + t * 11 + 4} y={-16 - i * 11} width={9} height={9} rx="2" fill="var(--ones)" />
        ))}
      </g>
    )
  }
  return (
    <svg viewBox={`0 0 ${W} 300`} className="viz viz-seesaw" role="img" aria-label={`Vippe: ${left} og ${right}`}>
      <path d={`M${cx} ${py}l-40 70h80z`} fill="var(--ink-2)" />
      <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${cx}px ${py}px`, transition: 'transform 900ms var(--ease-bounce)' }}>
        <rect x={cx - plank / 2} y={py - 10} width={plank} height={18} rx="9" fill="#b9855a" stroke="#6e4a2b" strokeWidth="3" />
        <g transform={`translate(0 ${py - 10})`}>
          {stack(left, cx - plank / 2 + 70)}
          {stack(right, cx + plank / 2 - 70)}
        </g>
        {showNumbers && (
          <g fontFamily="var(--font-display)" fontWeight="900" fontSize="44" textAnchor="middle">
            <text x={cx - plank / 2 + 70} y={py + 60} fill="var(--ink)">{left}</text>
            <text x={cx + plank / 2 - 70} y={py + 60} fill="var(--ink)">{right}</text>
          </g>
        )}
      </g>
      {sign && (
        <g className="anim-pop" style={{ transformOrigin: `${cx}px 90px` }}>
          <circle cx={cx} cy={90} r="46" fill="var(--surface)" stroke="var(--tone-ok)" strokeWidth="5" />
          <text x={cx} y={108} textAnchor="middle" fontSize="60" fontWeight="900" fill="var(--tone-ok)" fontFamily="var(--font-display)">
            {sign}
          </text>
        </g>
      )}
    </svg>
  )
}

// ───────────── Pardans (en-til-en-parring) ─────────────

export function PairDance({ a, b, iconA, iconB, labels, autoplay = true }: { a: number; b: number; iconA: IconName; iconB: IconName; labels?: [string, string]; autoplay?: boolean }) {
  const reduced = useReducedMotion()
  const pairs = Math.min(a, b)
  const [step, setStep] = useState(reduced || !autoplay ? pairs + 1 : 0)
  useEffect(() => {
    if (reduced || !autoplay) {
      setStep(pairs + 1)
      return
    }
    setStep(0)
    let i = 0
    const id = window.setInterval(() => {
      i++
      setStep(i)
      if (i > pairs) window.clearInterval(id)
    }, 420)
    return () => window.clearInterval(id)
  }, [a, b, pairs, reduced, autoplay])
  const n = Math.max(a, b, 1)
  const cell = 76
  const W = n * cell + 40
  const yA = 60
  const yB = 230
  // startpositioner: spredt
  const scatter = useMemo(() => {
    const rng = createRng(a * 31 + b * 7)
    return {
      A: Array.from({ length: a }, () => ({ dx: rng.int(-18, 18), dy: rng.int(-14, 14) })),
      B: Array.from({ length: b }, () => ({ dx: rng.int(-18, 18), dy: rng.int(-14, 14) })),
    }
  }, [a, b])
  const X = (i: number): number => 20 + cell / 2 + i * cell
  const more = a === b ? null : a > b ? 'A' : 'B'
  const done = step > pairs
  return (
    <svg viewBox={`0 0 ${W} 300`} className="viz viz-pairdance" role="img" aria-label={`Pardans: ${a} og ${b}`}>
      {Array.from({ length: Math.min(step, pairs) }, (_, i) => (
        <path key={i} d={`M${X(i)} ${yA + 30}V${yB - 30}`} stroke="var(--tone-ok)" strokeWidth="5" strokeLinecap="round" className="anim-fade" />
      ))}
      {Array.from({ length: a }, (_, i) => {
        const placed = i < step || i >= pairs
        const off = placed ? { dx: 0, dy: 0 } : (scatter.A[i] ?? { dx: 0, dy: 0 })
        const leftover = done && i >= pairs
        return (
          <g key={`a${i}`} style={{ transform: `translate(${X(i) + off.dx}px, ${yA + off.dy}px)`, transition: 'transform 380ms var(--ease)' }}>
            {leftover && <circle r="36" fill="none" stroke="var(--accent)" strokeWidth="4" strokeDasharray="6 5" />}
            <ObjIcon name={iconA} s={56} />
          </g>
        )
      })}
      {Array.from({ length: b }, (_, i) => {
        const placed = i < step || i >= pairs
        const off = placed ? { dx: 0, dy: 0 } : (scatter.B[i] ?? { dx: 0, dy: 0 })
        const leftover = done && i >= pairs
        return (
          <g key={`b${i}`} style={{ transform: `translate(${X(i) + off.dx}px, ${yB + off.dy}px)`, transition: 'transform 380ms var(--ease)' }}>
            {leftover && <circle r="36" fill="none" stroke="var(--accent)" strokeWidth="4" strokeDasharray="6 5" />}
            <ObjIcon name={iconB} s={56} />
          </g>
        )
      })}
      {labels && (
        <g fontSize="30" fontWeight="900" fill="var(--ink-2)">
          <text x={W - 8} y={yA + 10} textAnchor="end">{labels[0]}</text>
          <text x={W - 8} y={yB + 10} textAnchor="end">{labels[1]}</text>
        </g>
      )}
      {done && more && (
        <text x={X(pairs) + ((Math.max(a, b) - pairs - 1) * cell) / 2} y={more === 'A' ? yA + 62 : yB - 44} textAnchor="middle" fontSize="20" fontWeight="800" fill="var(--accent)" className="anim-fade">
          uden makker
        </text>
      )}
    </svg>
  )
}

// ───────────── "Tallet vender"-spejlet ─────────────

export function Mirror({ a, b }: { a: number; b: number }) {
  return (
    <div className="mirror" role="img" aria-label={`${a} og ${b} er to forskellige tal`}>
      <div className="mirror-side">
        <Numeral value={a} colorDigits />
        <TensOnesPic value={a} />
        <div className="mirror-cap">{talTilOrd(Math.floor(a / 10))} tiere</div>
      </div>
      <div className="mirror-glass" aria-hidden="true">
        <svg viewBox="0 0 40 200" width="40">
          <rect x="14" y="0" width="12" height="200" rx="6" fill="var(--tens-light)" stroke="var(--tens)" strokeWidth="2" />
          <path d="M20 30l-10 10 M20 30l10 10 M20 170l-10-10 M20 170l10-10" stroke="var(--ink-2)" strokeWidth="3" />
        </svg>
      </div>
      <div className="mirror-side">
        <Numeral value={b} colorDigits />
        <TensOnesPic value={b} />
        <div className="mirror-cap">{talTilOrd(Math.floor(b / 10))} tiere</div>
      </div>
    </div>
  )
}
