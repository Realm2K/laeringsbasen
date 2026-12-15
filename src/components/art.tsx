/** Egne illustrationer i SVG: ting, ledsageren "Hop", avatarer og færdighedsikoner. */
import type { IconName as ObjName } from '../generators/types'
import type { AvatarId } from '../storage/schema'

/** En ting (frugt/dyr/prik) tegnet i en 100×100-boks centreret i (x,y) med størrelse s. */
export function ObjIcon({ name, x = 0, y = 0, s = 100 }: { name: ObjName; x?: number; y?: number; s?: number }) {
  const k = s / 100
  return <g transform={`translate(${x - s / 2} ${y - s / 2}) scale(${k})`}>{OBJ[name]}</g>
}

const OBJ: Record<ObjName, React.ReactNode> = {
  aeble: (
    <g>
      <path d="M50 30c-8-8-34-8-36 18 0 22 16 42 26 42 5 0 7-3 10-3s5 3 10 3c10 0 26-20 26-42-2-26-28-26-36-18z" fill="#e0403a" stroke="#8c1f1a" strokeWidth="4" />
      <path d="M50 30c0-10 2-16 8-22" stroke="#6b3b14" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M56 18c10-8 20-6 24-2-8 8-18 8-24 2z" fill="#4caf50" stroke="#2e7d32" strokeWidth="3" />
      <ellipse cx="34" cy="46" rx="6" ry="10" fill="#fff" opacity=".35" />
    </g>
  ),
  jordbaer: (
    <g>
      <path d="M50 92C28 78 16 58 20 40c3-12 18-14 30-10 12-4 27-2 30 10 4 18-8 38-30 52z" fill="#e8344e" stroke="#8a1328" strokeWidth="4" />
      <path d="M30 30l10 6 10-12 10 12 10-6-6 12H36z" fill="#43a047" stroke="#1e6b25" strokeWidth="3" strokeLinejoin="round" />
      {[
        [36, 50], [50, 46], [64, 50], [42, 64], [58, 64], [50, 78],
      ].map(([cx, cy], i) => (
        <ellipse key={i} cx={cx} cy={cy} rx="2.5" ry="4" fill="#ffe082" />
      ))}
    </g>
  ),
  fisk: (
    <g>
      <path d="M14 50c14-22 44-26 62-8l14-12v40L76 58c-18 18-48 14-62-8z" fill="#29a5d6" stroke="#0d5c80" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="32" cy="46" r="5" fill="#fff" />
      <circle cx="33" cy="46" r="2.6" fill="#10202c" />
      <path d="M46 38c4 8 4 16 0 24" stroke="#0d5c80" strokeWidth="3" fill="none" />
    </g>
  ),
  mariehoene: (
    <g>
      <circle cx="50" cy="28" r="14" fill="#2b2b2b" />
      <ellipse cx="50" cy="58" rx="32" ry="32" fill="#e53935" stroke="#7f1512" strokeWidth="4" />
      <path d="M50 26v64" stroke="#2b2b2b" strokeWidth="4" />
      {[
        [36, 48], [64, 48], [34, 70], [66, 70], [50, 80],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="6" fill="#2b2b2b" />
      ))}
      <circle cx="44" cy="24" r="3" fill="#fff" />
      <circle cx="56" cy="24" r="3" fill="#fff" />
    </g>
  ),
  blomst: (
    <g>
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx="50" cy="28" rx="14" ry="20" fill="#f48fb1" stroke="#ad1457" strokeWidth="3" transform={`rotate(${r} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="13" fill="#ffca28" stroke="#c77800" strokeWidth="3" />
    </g>
  ),
  stjerne: <path d="M50 8l12 26 28 4-20 20 5 28-25-14-25 14 5-28-20-20 28-4z" fill="#ffc107" stroke="#b37400" strokeWidth="4" strokeLinejoin="round" />,
  prik: <circle cx="50" cy="50" r="36" fill="#7e57c2" stroke="#4527a0" strokeWidth="4" />,
  and: (
    <g>
      <ellipse cx="54" cy="64" rx="34" ry="22" fill="#ffd54f" stroke="#b28704" strokeWidth="4" />
      <circle cx="34" cy="36" r="16" fill="#ffd54f" stroke="#b28704" strokeWidth="4" />
      <path d="M16 38l-10 4 10 4z" fill="#ff8f00" stroke="#b25e00" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="30" cy="32" r="3.5" fill="#222" />
      <path d="M56 58c10-6 20-2 22 6" stroke="#b28704" strokeWidth="3" fill="none" />
    </g>
  ),
}

/** "Hop" – Leonoras ledsager. En rund grøn frø. mood: glad / tænker / jubel */
export function Frog({ size = 96, mood = 'glad', className }: { size?: number; mood?: 'glad' | 'taenker' | 'jubel'; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} aria-hidden="true">
      <ellipse cx="60" cy="108" rx="34" ry="6" fill="#000" opacity=".1" />
      {/* krop */}
      <ellipse cx="60" cy="74" rx="44" ry="34" fill="#5cbf5a" stroke="#2c7a2b" strokeWidth="4" />
      <ellipse cx="60" cy="84" rx="28" ry="18" fill="#c8eeb0" />
      {/* øjne */}
      <circle cx="38" cy="38" r="17" fill="#5cbf5a" stroke="#2c7a2b" strokeWidth="4" />
      <circle cx="82" cy="38" r="17" fill="#5cbf5a" stroke="#2c7a2b" strokeWidth="4" />
      <circle cx="38" cy="38" r="10" fill="#fff" />
      <circle cx="82" cy="38" r="10" fill="#fff" />
      {mood === 'jubel' ? (
        <>
          <path d="M31 40q7-8 14 0" stroke="#1d1d1d" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M75 40q7-8 14 0" stroke="#1d1d1d" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx={mood === 'taenker' ? 42 : 39} cy={mood === 'taenker' ? 35 : 39} r="5" fill="#1d1d1d" />
          <circle cx={mood === 'taenker' ? 86 : 83} cy={mood === 'taenker' ? 35 : 39} r="5" fill="#1d1d1d" />
        </>
      )}
      {/* kinder */}
      <ellipse cx="30" cy="70" rx="8" ry="5" fill="#ff9e80" opacity=".8" />
      <ellipse cx="90" cy="70" rx="8" ry="5" fill="#ff9e80" opacity=".8" />
      {/* mund */}
      {mood === 'taenker' ? (
        <path d="M50 70q10 4 20 0" stroke="#1f5c1e" strokeWidth="4" fill="none" strokeLinecap="round" />
      ) : (
        <path d={mood === 'jubel' ? 'M42 62q18 22 36 0z' : 'M44 64q16 14 32 0'} stroke="#1f5c1e" strokeWidth="4" fill={mood === 'jubel' ? '#e85a6a' : 'none'} strokeLinecap="round" strokeLinejoin="round" />
      )}
      {/* fødder */}
      <ellipse cx="28" cy="104" rx="14" ry="6" fill="#5cbf5a" stroke="#2c7a2b" strokeWidth="3" />
      <ellipse cx="92" cy="104" rx="14" ry="6" fill="#5cbf5a" stroke="#2c7a2b" strokeWidth="3" />
    </svg>
  )
}

export const AVATARS: { id: AvatarId; navn: string }[] = [
  { id: 'raev', navn: 'Ræv' },
  { id: 'ugle', navn: 'Ugle' },
  { id: 'kat', navn: 'Kat' },
  { id: 'pindsvin', navn: 'Pindsvin' },
  { id: 'hval', navn: 'Hval' },
  { id: 'robot', navn: 'Robot' },
  { id: 'raket', navn: 'Raket' },
  { id: 'drage', navn: 'Drage' },
]

export function Avatar({ id, size = 64 }: { id: AvatarId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill={AV_BG[id]} />
      {AV[id]}
    </svg>
  )
}

const AV_BG: Record<AvatarId, string> = {
  raev: '#ffe0c7',
  ugle: '#e6dcf7',
  kat: '#fde3ec',
  pindsvin: '#efe4d3',
  hval: '#d5ecfb',
  robot: '#dfe6f0',
  raket: '#1b2b4d',
  drage: '#daf3dc',
}

const AV: Record<AvatarId, React.ReactNode> = {
  raev: (
    <g>
      <path d="M22 26l14 22h28l14-22-12 30H34z" fill="#e8741c" />
      <path d="M22 26l12 30c4 18 28 26 32 0l12-30-14 22H36z" fill="#f08a2c" stroke="#9a4a0c" strokeWidth="3" strokeLinejoin="round" />
      <path d="M34 60c6 14 26 14 32 0-6 4-26 4-32 0z" fill="#fff" />
      <circle cx="40" cy="50" r="4" fill="#2a1a0c" />
      <circle cx="60" cy="50" r="4" fill="#2a1a0c" />
      <circle cx="50" cy="66" r="4" fill="#2a1a0c" />
    </g>
  ),
  ugle: (
    <g>
      <ellipse cx="50" cy="56" rx="28" ry="30" fill="#8e6cc9" stroke="#4d3480" strokeWidth="3" />
      <path d="M24 30l10 12 M76 30l-10 12" stroke="#4d3480" strokeWidth="5" strokeLinecap="round" />
      <circle cx="40" cy="48" r="11" fill="#fff" />
      <circle cx="60" cy="48" r="11" fill="#fff" />
      <circle cx="40" cy="48" r="5" fill="#222" />
      <circle cx="60" cy="48" r="5" fill="#222" />
      <path d="M46 58l4 8 4-8z" fill="#ffb300" />
      <ellipse cx="50" cy="76" rx="14" ry="8" fill="#c9b5ec" />
    </g>
  ),
  kat: (
    <g>
      <path d="M24 30l8 22h36l8-22-16 12H40z" fill="#e57f9e" stroke="#9c3a59" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="50" cy="58" r="26" fill="#f29cb6" stroke="#9c3a59" strokeWidth="3" />
      <circle cx="40" cy="54" r="4" fill="#2a1520" />
      <circle cx="60" cy="54" r="4" fill="#2a1520" />
      <path d="M46 64l4 3 4-3" stroke="#2a1520" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M26 62h12 M62 62h12 M28 68l10-2 M72 68l-10-2" stroke="#9c3a59" strokeWidth="2" strokeLinecap="round" />
    </g>
  ),
  pindsvin: (
    <g>
      <path d="M16 64c0-26 20-40 40-38 20 2 30 20 28 38z" fill="#7a5532" stroke="#4a3018" strokeWidth="3" />
      {[24, 34, 44, 54, 64, 74].map((x) => (
        <path key={x} d={`M${x} ${40 - (x % 20) / 4}l4-12 4 12`} fill="#4a3018" />
      ))}
      <ellipse cx="60" cy="66" rx="24" ry="16" fill="#e9c99d" stroke="#4a3018" strokeWidth="3" />
      <circle cx="62" cy="62" r="4" fill="#222" />
      <circle cx="82" cy="68" r="4" fill="#222" />
    </g>
  ),
  hval: (
    <g>
      <path d="M14 58c0-18 18-30 38-30s34 14 34 28c0 16-16 24-36 24-20 0-36-6-36-22z" fill="#3a8fd8" stroke="#1b5a92" strokeWidth="3" />
      <path d="M14 58c10 6 62 8 72-2-4 14-18 24-36 24-20 0-32-8-36-22z" fill="#cde6fb" />
      <circle cx="66" cy="50" r="4" fill="#0d2a45" />
      <path d="M44 28c0-8 4-12 8-14 M52 28c2-6 6-8 10-8" stroke="#3a8fd8" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  ),
  robot: (
    <g>
      <rect x="26" y="34" width="48" height="40" rx="10" fill="#9fb3c8" stroke="#425466" strokeWidth="3" />
      <path d="M50 34V22" stroke="#425466" strokeWidth="4" />
      <circle cx="50" cy="20" r="5" fill="#ff7043" />
      <rect x="34" y="44" width="12" height="10" rx="3" fill="#22313f" />
      <rect x="54" y="44" width="12" height="10" rx="3" fill="#22313f" />
      <circle cx="40" cy="49" r="2.5" fill="#6ff" />
      <circle cx="60" cy="49" r="2.5" fill="#6ff" />
      <path d="M38 64h24" stroke="#22313f" strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  raket: (
    <g>
      {[[20, 24], [78, 30], [26, 78], [80, 74], [50, 14]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2" fill="#fff" opacity=".8" />
      ))}
      <path d="M50 14c14 10 18 30 12 50H38c-6-20-2-40 12-50z" fill="#e8ecf4" stroke="#7c8aa5" strokeWidth="3" />
      <circle cx="50" cy="38" r="7" fill="#4c8dff" stroke="#1d3360" strokeWidth="3" />
      <path d="M38 52l-10 14h10z M62 52l10 14H62z" fill="#ff5d73" />
      <path d="M42 66c2 10 6 14 8 18 2-4 6-8 8-18z" fill="#ffb300" />
    </g>
  ),
  drage: (
    <g>
      <path d="M30 30l6 10 M70 30l-6 10" stroke="#2e7d32" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="50" cy="56" rx="28" ry="24" fill="#66bb6a" stroke="#2e7d32" strokeWidth="3" />
      <ellipse cx="50" cy="66" rx="16" ry="10" fill="#c5e8c6" />
      <circle cx="40" cy="50" r="4" fill="#1b3a1c" />
      <circle cx="60" cy="50" r="4" fill="#1b3a1c" />
      <circle cx="45" cy="66" r="2" fill="#2e7d32" />
      <circle cx="55" cy="66" r="2" fill="#2e7d32" />
      <path d="M40 32l4-8 4 8 4-8 4 8 4-8" stroke="#2e7d32" strokeWidth="3" fill="none" strokeLinejoin="round" />
    </g>
  ),
}

/** Ikoner til færdigheder og spil. 48×48-boks. */
export function SkillIcon({ name, size = 48 }: { name: string; size?: number }) {
  const c = 'currentColor'
  const node = (() => {
    switch (name) {
      case 'aeble':
        return <ObjIcon name="aeble" x={24} y={24} s={40} />
      case 'tierramme':
        return (
          <g>
            <rect x="4" y="12" width="40" height="24" rx="3" fill="none" stroke={c} strokeWidth="3" />
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={10 + i * 7} cy="19" r="2.8" fill={c} />
            ))}
            {[0, 1].map((i) => (
              <circle key={i} cx={10 + i * 7} cy="29" r="2.8" fill={c} />
            ))}
          </g>
        )
      case 'trappe':
        return <path d="M6 40h36V8h-9v8h-9v8h-9v8H6z" fill="var(--ones)" stroke={c} strokeWidth="2.5" strokeLinejoin="round" />
      case 'tallinje':
        return (
          <g stroke={c} strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M4 34h40 M8 30v8 M18 30v8 M28 30v8 M38 30v8" />
            <path d="M10 26q8-16 16 0 M26 26q6-12 12 0" strokeDasharray="3 3" />
          </g>
        )
      case 'tierstang':
        return (
          <g>
            <rect x="10" y="4" width="10" height="40" rx="2" fill="var(--tens)" />
            {[1, 2, 3, 4].map((i) => (
              <rect key={i} x="26" y={44 - i * 10} width="9" height="9" rx="2" fill="var(--ones)" />
            ))}
          </g>
        )
      case 'tieren':
        return (
          <g fontFamily="var(--font-round)" fontWeight="900" fontSize="28" textAnchor="middle">
            <text x="15" y="34" fill="var(--tens)">7</text>
            <text x="33" y="34" fill="var(--ones)">2</text>
            <rect x="6" y="38" width="18" height="4" rx="2" fill="var(--tens)" />
            <rect x="29" y="38" width="6" height="4" rx="1" fill="var(--ones)" />
          </g>
        )
      case 'vippe':
        return (
          <g fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 30l36-10 M24 26l-6 14h12z" />
            <rect x="6" y="20" width="8" height="8" fill="var(--ones)" stroke="none" />
            <path d="M20 8l-8 6 8 6 M30 8l8 6-8 6" />
          </g>
        )
      case 'stang':
        return (
          <g>
            <rect x="3" y="18" width="42" height="12" rx="2" fill="none" stroke={c} strokeWidth="2.5" />
            <rect x="3" y="18" width="12.6" height="12" rx="2" fill="var(--accent)" />
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
              <path key={i} d={`M${3 + i * 4.2} 18v12`} stroke={c} strokeWidth="1" />
            ))}
          </g>
        )
      case 'kvadrat':
        return (
          <g>
            <rect x="6" y="6" width="36" height="36" fill="none" stroke={c} strokeWidth="2.5" />
            <rect x="6" y="6" width="36" height="10.8" fill="var(--accent)" />
            <rect x="6" y="16.8" width="7.2" height="3.6" fill="var(--accent)" />
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
              <g key={i}>
                <path d={`M${6 + i * 3.6} 6v36`} stroke={c} strokeWidth=".6" />
                <path d={`M6 ${6 + i * 3.6}h36`} stroke={c} strokeWidth=".6" />
              </g>
            ))}
          </g>
        )
      case 'positionstavle':
        return (
          <g fontFamily="var(--font-tech)" fontWeight="700" fontSize="16" textAnchor="middle" fill={c}>
            <rect x="2" y="10" width="44" height="28" rx="3" fill="none" stroke={c} strokeWidth="2.5" />
            <path d="M16 10v28 M32 10v28" stroke={c} strokeWidth="1.5" />
            <text x="9" y="30">2</text>
            <text x="24" y="30">0</text>
            <text x="39" y="30">7</text>
            <circle cx="16" cy="32" r="2.5" fill="var(--accent)" />
          </g>
        )
      case 'sammenlign':
        return (
          <g fontFamily="var(--font-tech)" fontWeight="700" fontSize="13" fill={c}>
            <text x="2" y="22">0,5</text>
            <text x="22" y="40">0,25</text>
            <path d="M30 10l-8 6 8 6" stroke="var(--accent)" strokeWidth="3" fill="none" />
          </g>
        )
      case 'zoom':
        return (
          <g fill="none" stroke={c} strokeWidth="2.5" strokeLinecap="round">
            <path d="M2 40h44 M6 36v8 M42 36v8" />
            <circle cx="22" cy="18" r="11" />
            <path d="M30 26l8 8" />
            <path d="M16 18h12 M19 15v6 M25 15v6" strokeWidth="1.5" />
          </g>
        )
      case 'kurv':
      case 'butikken':
        return (
          <g fill="none" stroke={c} strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round">
            <path d="M4 18h40l-5 22H9z M14 18l8-12 M34 18l-8-12" />
            <circle cx="20" cy="30" r="4" fill="var(--warn)" stroke="none" />
            <circle cx="30" cy="30" r="4" fill="var(--accent)" stroke="none" />
          </g>
        )
      case 'maal':
        return (
          <g fill="none" stroke={c} strokeWidth="2.5">
            <rect x="2" y="16" width="44" height="16" rx="2" fill="var(--warn)" stroke={c} />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <path key={i} d={`M${4 + i * 4} 16v${i % 5 === 0 ? 9 : 5}`} strokeWidth="1.5" />
            ))}
          </g>
        )
      case 'pizza':
        return (
          <g>
            <circle cx="24" cy="24" r="20" fill="#ffd27a" stroke={c} strokeWidth="2.5" />
            <path d="M24 24V4 A20 20 0 0 1 44 24z" fill="#e8574a" stroke={c} strokeWidth="2.5" />
            <path d="M24 24H4 M24 24v20" stroke={c} strokeWidth="2.5" />
          </g>
        )
      case 'broek':
        return (
          <g fontFamily="var(--font-tech)" fontWeight="700" fontSize="18" textAnchor="middle" fill={c}>
            <text x="24" y="20">3</text>
            <path d="M12 25h24" stroke={c} strokeWidth="3" />
            <text x="24" y="43">4</text>
          </g>
        )
      case 'vaeg':
        return (
          <g stroke={c} strokeWidth="2" fill="none">
            <rect x="2" y="6" width="44" height="10" fill="var(--accent)" />
            <path d="M2 16h44v10H2z M24 16v10" />
            <path d="M2 26h44v10H2z M16.7 26v10 M31.3 26v10" />
            <path d="M2 36h44v8H2z M13 36v8 M24 36v8 M35 36v8" />
          </g>
        )
      case 'kage':
        return (
          <g stroke={c} strokeWidth="2.5" fill="none">
            <rect x="4" y="18" width="40" height="22" rx="3" fill="#f3c6a5" />
            <path d="M4 24h40" stroke="#e86a92" strokeWidth="5" />
            <path d="M14 18v22 M24 18v22 M34 18v22" strokeDasharray="3 2" />
            <path d="M24 6v8" stroke="#ff9800" strokeWidth="3" />
          </g>
        )
      case 'grupper':
        return (
          <g>
            {[10, 24, 38].map((cx, gi) => (
              <g key={cx}>
                <circle cx={cx} cy="24" r="10" fill="none" stroke={c} strokeWidth="2" />
                {[0, 1].map((i) => (
                  <circle key={i} cx={cx - 3 + i * 6} cy="24" r="2.6" fill={gi < 2 ? 'var(--accent)' : c} />
                ))}
              </g>
            ))}
          </g>
        )
      case 'plus':
        return (
          <g fontFamily="var(--font-tech)" fontWeight="700" fontSize="13" fill={c}>
            <text x="2" y="20">1/4</text>
            <text x="20" y="20">+</text>
            <text x="28" y="20">2/4</text>
            <text x="14" y="40" fill="var(--accent)">= 3/4</text>
          </g>
        )
      case 'bro':
        return (
          <g fill="none" stroke={c} strokeWidth="2.5" strokeLinecap="round">
            <path d="M2 34h44 M4 34q20-28 40 0 M12 34V24 M24 34V20 M36 34V24" />
            <text x="2" y="46" fontSize="10" fontFamily="var(--font-tech)" fill={c} stroke="none">1/2</text>
            <text x="30" y="46" fontSize="10" fontFamily="var(--font-tech)" fill={c} stroke="none">0,5</text>
          </g>
        )
      case 'kort':
        return (
          <g>
            <rect x="6" y="8" width="22" height="32" rx="4" fill="var(--surface)" stroke={c} strokeWidth="2.5" transform="rotate(-8 17 24)" />
            <rect x="20" y="8" width="22" height="32" rx="4" fill="var(--surface)" stroke={c} strokeWidth="2.5" transform="rotate(8 31 24)" />
            <text x="31" y="30" textAnchor="middle" fontWeight="900" fontSize="14" fill="var(--tens)" transform="rotate(8 31 24)">9</text>
          </g>
        )
      case 'gaet':
        return (
          <g fill="none" stroke={c} strokeWidth="2.8" strokeLinecap="round">
            <path d="M4 38h40 M10 34v8 M38 34v8" />
            <path d="M18 12a6 6 0 1 1 8 5.6c-1 .5-2 1.4-2 2.4v2 M24 28v.5" />
          </g>
        )
      case 'hus':
        return (
          <g stroke={c} strokeWidth="2.5" strokeLinejoin="round">
            <path d="M6 22L24 8l18 14v20H6z" fill="var(--surface-2)" />
            <rect x="19" y="28" width="10" height="14" fill="var(--ones)" />
            <text x="24" y="24" textAnchor="middle" fontWeight="900" fontSize="10" fill={c} stroke="none">7</text>
          </g>
        )
      case 'sigte':
        return (
          <g fill="none" stroke={c} strokeWidth="2.5">
            <circle cx="24" cy="24" r="18" />
            <circle cx="24" cy="24" r="9" />
            <circle cx="24" cy="24" r="2.5" fill="var(--accent)" stroke="none" />
            <path d="M24 2v8 M24 38v8 M2 24h8 M38 24h8" />
          </g>
        )
      case 'duel':
        return (
          <g fontFamily="var(--font-tech)" fontWeight="700" fontSize="14" fill={c} textAnchor="middle">
            <rect x="2" y="10" width="20" height="28" rx="3" fill="none" stroke={c} strokeWidth="2.5" />
            <rect x="26" y="10" width="20" height="28" rx="3" fill="none" stroke="var(--accent)" strokeWidth="2.5" />
            <text x="12" y="29">8</text>
            <text x="36" y="29" fill="var(--accent)">3</text>
          </g>
        )
      case 'ballon':
        return (
          <g>
            <path d="M24 34c-2 4 2 6 0 10" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="24" cy="18" rx="12" ry="14" fill="#e8508f" stroke={c} strokeWidth="2.5" />
            <path d="M21 32l3-2 3 2z" fill="#e8508f" stroke={c} strokeWidth="2" strokeLinejoin="round" />
            <ellipse cx="19" cy="12" rx="3" ry="4.5" fill="#fff" opacity=".55" />
          </g>
        )
      case 'krokodille':
        return (
          <g stroke={c} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M4 28c0-8 6-12 14-12h4l22-6-2 6-14 6h16l-2 6-22 2c-8 0-16 1-16-2z" fill="#5cbf5a" />
            <circle cx="18" cy="16" r="4" fill="#fff" />
            <circle cx="18.5" cy="16" r="1.6" fill={c} stroke="none" />
            <path d="M24 22l2 3 2-3 2 3 2-3" fill="#fff" strokeWidth="1.6" />
          </g>
        )
      case 'sten':
        return (
          <g stroke={c} strokeWidth="2.2">
            <path d="M2 34q22-8 44 0v8H2z" fill="#9fd6f5" strokeWidth="0" />
            <ellipse cx="10" cy="33" rx="7" ry="4" fill="#cfc6b8" />
            <ellipse cx="24" cy="31" rx="7" ry="4" fill="#cfc6b8" />
            <ellipse cx="38" cy="33" rx="7" ry="4" fill="#cfc6b8" />
            <text x="10" y="35.5" textAnchor="middle" fontSize="7" fontWeight="900" fill={c} stroke="none">1</text>
            <text x="24" y="33.5" textAnchor="middle" fontSize="7" fontWeight="900" fill={c} stroke="none">2</text>
            <text x="38" y="35.5" textAnchor="middle" fontSize="7" fontWeight="900" fill={c} stroke="none">3</text>
            <path d="M8 22q8-12 16-4q8-10 16 2" fill="none" strokeDasharray="3 3" strokeLinecap="round" />
          </g>
        )
      case 'fabrik':
        return (
          <g stroke={c} strokeWidth="2.2" strokeLinejoin="round">
            <rect x="4" y="34" width="40" height="8" rx="4" fill="var(--surface-2)" />
            <circle cx="10" cy="38" r="2" fill={c} />
            <circle cx="24" cy="38" r="2" fill={c} />
            <circle cx="38" cy="38" r="2" fill={c} />
            <rect x="10" y="6" width="7" height="26" rx="1.5" fill="var(--tens)" />
            <rect x="21" y="25" width="7" height="7" rx="1.5" fill="var(--ones)" />
            <rect x="30" y="25" width="7" height="7" rx="1.5" fill="var(--ones)" />
            <rect x="30" y="16" width="7" height="7" rx="1.5" fill="var(--ones)" />
          </g>
        )
      case 'telt':
        return (
          <g stroke={c} strokeWidth="2.4" strokeLinejoin="round">
            <path d="M24 6L4 40h40z" fill="#ffd54f" />
            <path d="M24 6L14 40M24 6l10 34" fill="none" />
            <path d="M24 6V2l6 2-6 2" fill="#d9468a" />
            <path d="M19 40q5-12 10 0" fill="#d9468a" />
          </g>
        )
      default:
        return <circle cx="24" cy="24" r="16" fill="none" stroke={c} strokeWidth="3" />
    }
  })()
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {node}
    </svg>
  )
}
