/** Tegninger til Leonoras spil: krokodille, balloner, sten og illustrationer til legepladsen. Alt er egne SVG-tegninger. */
import type { CSSProperties, ReactNode } from 'react'
import { Frog, ObjIcon } from '../components/art'

const GREEN = '#5cbf5a'
const GREEN_D = '#2c7a2b'
const GREEN_L = '#8fd68c'

/** Krokodille set fra siden. `facing` er den side, munden vender mod; `open` 0–1. */
export function Crocodile({ facing, open, mood = 'glad', className }: { facing: 'left' | 'right'; open: number; mood?: 'glad' | 'hmm'; className?: string }) {
  const a = Math.max(0, Math.min(1, open)) * 24
  const flip: CSSProperties = { transform: facing === 'left' ? 'scaleX(-1)' : 'none', transformOrigin: '140px 90px', transition: 'transform 380ms cubic-bezier(.22,1,.36,1)' }
  const jaw = (deg: number, oy: number): CSSProperties => ({ transform: `rotate(${deg}deg)`, transformOrigin: `118px ${oy}px`, transition: 'transform 320ms cubic-bezier(.34,1.56,.64,1)' })
  return (
    <svg viewBox="0 0 280 180" className={`croc${className ? ` ${className}` : ''}`} role="img" aria-label={`Krokodille med munden mod ${facing === 'left' ? 'venstre' : 'højre'}`}>
      <ellipse cx="130" cy="166" rx="110" ry="10" fill="#000" opacity=".08" />
      <g style={flip}>
        {/* krop og hale */}
        <path d="M14 128C6 108 26 90 52 88c22-2 44-6 66-8l4 44c-30 10-60 18-82 18-14 0-22-6-26-14z" fill={GREEN} stroke={GREEN_D} strokeWidth="5" strokeLinejoin="round" />
        <path d="M40 92l8-12 8 10 8-12 8 10 8-11 8 10" fill={GREEN_L} stroke={GREEN_D} strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="62" cy="146" rx="14" ry="9" fill={GREEN} stroke={GREEN_D} strokeWidth="4" />
        {/* underkæbe */}
        <g className="croc-jaw-lo" style={jaw(a, 104)}>
          <path d="M108 102l136 6c10 1 12 12 2 16l-126 10c-12 0-18-18-12-32z" fill={GREEN_L} stroke={GREEN_D} strokeWidth="5" strokeLinejoin="round" />
          {[136, 158, 180, 202, 222].map((x) => (
            <path key={x} d={`M${x} ${105 + (x - 120) * 0.04}l7-13 7 13z`} fill="#fff" stroke={GREEN_D} strokeWidth="2" strokeLinejoin="round" />
          ))}
        </g>
        {/* overkæbe med øje */}
        <g className="croc-jaw-up" style={jaw(-a, 98)}>
          <path d="M96 66c6-16 30-20 44-6l110 24c12 4 12 18 0 20l-140 2c-14-2-20-24-14-40z" fill={GREEN} stroke={GREEN_D} strokeWidth="5" strokeLinejoin="round" />
          {[138, 160, 182, 204, 226].map((x) => (
            <path key={x} d={`M${x} ${103 - (x - 120) * 0.01}l7 12 7-12z`} fill="#fff" stroke={GREEN_D} strokeWidth="2" strokeLinejoin="round" />
          ))}
          <circle cx="240" cy="88" r="3.5" fill={GREEN_D} />
          <circle cx="124" cy="56" r="20" fill="#fff" stroke={GREEN_D} strokeWidth="5" />
          <circle cx={mood === 'hmm' ? 122 : 130} cy={mood === 'hmm' ? 52 : 57} r="8" fill="#2b2340" />
          <circle cx={mood === 'hmm' ? 125 : 133} cy={mood === 'hmm' ? 49 : 54} r="2.6" fill="#fff" />
          {mood === 'hmm' && <path d="M106 38q18-8 34 0" fill="none" stroke={GREEN_D} strokeWidth="4" strokeLinecap="round" />}
        </g>
      </g>
    </svg>
  )
}

export const BALLOON_COLORS = ['#e8508f', '#3e8ef0', '#f5a524', '#36b37e', '#8b5cf6', '#ef6a3a']

/** Ballon med et hvidt mærke i midten (tal eller prikker), så indholdet altid kan læses. */
export function Balloon({ color, children, label }: { color: string; children: ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 120 190" className="balloon-svg" role="img" aria-label={label}>
      <path d="M60 136c-6 10 6 18 0 28s6 16 0 24" fill="none" stroke="#7a6a58" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M60 4C100 4 116 40 112 70c-4 34-34 56-52 58-18-2-48-24-52-58C4 40 20 4 60 4z" fill={color} stroke="rgba(0,0,0,.18)" strokeWidth="3" />
      <path d="M53 134l7-7 7 7z" fill={color} stroke="rgba(0,0,0,.25)" strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx="34" cy="38" rx="10" ry="18" fill="#fff" opacity=".35" transform="rotate(20 34 38)" />
      <circle cx="60" cy="66" r="38" fill="#fff" />
      {children}
    </svg>
  )
}

/** Prikker i to rækker af fem (som en tierramme) – til ballonerne, før tallene er på plads. */
export function DotBadge({ count, cx = 60, cy = 66 }: { count: number; cx?: number; cy?: number }) {
  const rows = count > 5 ? 2 : 1
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const r = Math.floor(i / 5)
        const c = i % 5
        const inRow = r === 0 ? Math.min(5, count) : count - 5
        const x = cx + (c - (inRow - 1) / 2) * 13
        const y = cy + (rows === 1 ? 0 : r === 0 ? -8 : 8)
        return <circle key={i} cx={x} cy={y} r="5.4" fill="#2b2340" />
      })}
    </g>
  )
}

/** Tal med blå tier og orange ener (samme farvekode som klodserne). */
export function NumText({ value, x, y, size }: { value: number; x: number; y: number; size: number }) {
  const s = String(value)
  if (s.length === 2) {
    return (
      <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="900" fontFamily="var(--font-round)">
        <tspan fill="var(--tens)">{s[0]}</tspan>
        <tspan fill="var(--ones)">{s[1]}</tspan>
      </text>
    )
  }
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="900" fontFamily="var(--font-round)" fill="#2b2340">
      {s}
    </text>
  )
}

/** Illustrationer til legepladsens fliser. */
export function GameArt({ id }: { id: string }) {
  const scene = (() => {
    switch (id) {
      case 'hoejest-vinder':
        return (
          <g>
            <rect width="240" height="150" fill="#ffe7c2" />
            <g transform="rotate(-10 92 80)">
              <rect x="54" y="26" width="76" height="104" rx="12" fill="#fff" stroke="#2b2340" strokeWidth="4" />
              <NumText value={27} x={92} y={92} size={40} />
            </g>
            <g transform="rotate(9 150 78)">
              <rect x="112" y="24" width="76" height="104" rx="12" fill="#fff" stroke="#2b2340" strokeWidth="4" />
              <NumText value={72} x={150} y={90} size={40} />
            </g>
            <path d="M196 22l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#f5b400" stroke="#9a6b00" strokeWidth="2" />
          </g>
        )
      case 'gaet-mit-tal':
        return (
          <g>
            <rect width="240" height="150" fill="#dff0ff" />
            <path d="M20 116h200" stroke="#2b2340" strokeWidth="5" strokeLinecap="round" />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <path key={i} d={`M${30 + i * 18} ${i % 5 === 0 ? 104 : 108}v${i % 5 === 0 ? 24 : 16}`} stroke="#2b2340" strokeWidth="3" />
            ))}
            <rect x="84" y="100" width="72" height="32" rx="10" fill="#36b37e" opacity=".25" />
            <circle cx="170" cy="46" r="30" fill="#fff" stroke="#2b2340" strokeWidth="4" />
            <text x="170" y="60" textAnchor="middle" fontSize="40" fontWeight="900" fill="#d9468a" fontFamily="var(--font-round)">?</text>
            <g transform="translate(46 34) scale(.55)">
              <Frog size={120} mood="taenker" />
            </g>
          </g>
        )
      case 'talgaden':
        return (
          <g>
            <rect width="240" height="150" fill="#e6f6e4" />
            <rect y="118" width="240" height="32" fill="#d8d2c8" />
            {[0, 1, 2, 3].map((i) => (
              <g key={i} transform={`translate(${22 + i * 52} 50)`}>
                <path d="M0 22L22 2l22 20z" fill={['#d9468a', '#3e8ef0', '#f5a524', '#36b37e'][i]} />
                <rect x="4" y="22" width="36" height="46" fill="#fff4e2" stroke="#e8c79a" strokeWidth="3" />
                <rect x="16" y="44" width="12" height="24" rx="6" fill="#c58b54" />
                <text x="22" y="86" textAnchor="middle" fontSize="18" fontWeight="900" fill="#2b2340" fontFamily="var(--font-round)">
                  {i + 1}
                </text>
              </g>
            ))}
          </g>
        )
      case 'ballonerne':
        return (
          <g>
            <rect width="240" height="150" fill="#d6efff" />
            <ellipse cx="190" cy="30" rx="30" ry="12" fill="#fff" />
            <ellipse cx="44" cy="124" rx="34" ry="12" fill="#fff" />
            {[
              [60, 20, 0, 3],
              [118, 6, 1, 8],
              [176, 26, 2, 5],
            ].map(([x, y, c, n]) => (
              <g key={c} transform={`translate(${x! - 34} ${y}) scale(.57)`}>
                <Balloon color={BALLOON_COLORS[c!]!} label="">
                  <NumText value={n!} x={60} y={82} size={46} />
                </Balloon>
              </g>
            ))}
          </g>
        )
      case 'krokodillen':
        return (
          <g>
            <rect width="240" height="150" fill="#d9f3e6" />
            <rect y="118" width="240" height="32" fill="#9fd6f5" />
            <g transform="translate(6 20) scale(.62)">
              <Crocodile facing="right" open={0.9} />
            </g>
            <g transform="translate(176 70)">
              <circle r="32" fill="#fff" stroke="#e8c79a" strokeWidth="4" />
              <ObjIcon name="fisk" x={-10} y={-8} s={26} />
              <ObjIcon name="fisk" x={12} y={-8} s={26} />
              <ObjIcon name="fisk" x={0} y={12} s={26} />
            </g>
          </g>
        )
      case 'froeens-bro':
        return (
          <g>
            <rect width="240" height="150" fill="#e6f6e4" />
            <path d="M40 40h160v100H40z" fill="#9fd6f5" />
            <path d="M0 40h44v110H0zM196 40h44v110h-44z" fill="#8fd68c" />
            {[0, 1, 2].map((i) => (
              <g key={i}>
                <ellipse cx={74 + i * 46} cy={98} rx="20" ry="11" fill="#cfc6b8" stroke="#8b7f6e" strokeWidth="3" />
                <text x={74 + i * 46} y={104} textAnchor="middle" fontSize="16" fontWeight="900" fill="#2b2340" fontFamily="var(--font-round)">
                  {[2, 5, 9][i]}
                </text>
              </g>
            ))}
            <path d="M24 70q25-40 50 10" fill="none" stroke="#2b2340" strokeWidth="3" strokeDasharray="5 5" strokeLinecap="round" />
            <g transform="translate(2 44) scale(.36)">
              <Frog size={120} mood="glad" />
            </g>
            <path d="M218 58v-30l18 8-18 8" fill="#d9468a" stroke="#2b2340" strokeWidth="2.5" strokeLinejoin="round" />
          </g>
        )
      case 'klodsfabrikken':
        return (
          <g>
            <rect width="240" height="150" fill="#fff0dc" />
            <rect x="20" y="114" width="200" height="16" rx="8" fill="#5a4f73" />
            {[40, 80, 120, 160, 200].map((x) => (
              <circle key={x} cx={x} cy="122" r="5" fill="#fff" />
            ))}
            {[0, 1, 2].map((i) => (
              <rect key={i} x={50 + i * 20} y="34" width="16" height="78" rx="3" fill="var(--tens)" stroke="var(--tens-dark)" strokeWidth="2.5" />
            ))}
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={124 + (i % 2) * 20} y={74 + Math.floor(i / 2) * 20} width="16" height="16" rx="3" fill="var(--ones)" stroke="var(--ones-dark)" strokeWidth="2.5" />
            ))}
            <rect x="170" y="30" width="54" height="40" rx="10" fill="#fff" stroke="#2b2340" strokeWidth="3" />
            <NumText value={34} x={197} y={62} size={28} />
          </g>
        )
      default:
        return <rect width="240" height="150" fill="#eee" />
    }
  })()
  return (
    <svg viewBox="0 0 240 150" className="game-art" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {scene}
    </svg>
  )
}
