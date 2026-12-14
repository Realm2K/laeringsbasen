/** Forklar-tilstand: alle manipulativer på en tavle, kan vises i fuld skærm. */
import { useRef, useState, type ReactNode } from 'react'
import { formatQ } from '../../core/format'
import { type Q, dec, q } from '../../core/q'
import { tiereOgEnere, talTilOrd } from '../../core/talord'
import { Icon } from '../../components/Icon'
import { TensOnesBuilder } from '../../components/manip/TensOnesBuilder'
import { HopLine, Mirror, PairDance, Seesaw, TenFrame, Towers } from '../../components/manip/leo'
import { Bar10, DoubleLine, FractionShape, FractionWall, Grid100, Money, PlaceValueBuilder, Tape, ZoomLine } from '../../components/manip/fred'
import { speak } from '../../speech/speech'

function Stepper({ label, value, onChange, min, max, step = 1, show }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number; show?: string }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span className="stepper-label">{label}</span>
      <button type="button" className="btn btn-icon btn-soft" aria-label={`${label}: mindre`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>
        <Icon name="minus" size={18} />
      </button>
      <span className="stepper-val tabular" aria-live="polite">
        {show ?? value}
      </span>
      <button type="button" className="btn btn-icon btn-soft" aria-label={`${label}: større`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  )
}

function TenFrameBoard() {
  const [cells, setCells] = useState<boolean[]>(Array(10).fill(false))
  const n = cells.filter(Boolean).length
  return (
    <>
      <TenFrame count={n} filled={cells} onToggle={(i) => setCells((c) => c.map((v, j) => (j === i ? !v : v)))} />
      <p className="board-readout">
        {n} – {talTilOrd(n)}
        {n < 10 && ` · ${10 - n} mangler til 10`}
      </p>
    </>
  )
}

function TensOnesBoard() {
  const [t, setT] = useState(2)
  const [o, setO] = useState(7)
  return <TensOnesBuilder tens={t} ones={o} onChange={(a, b) => { setT(a); setO(b) }} />
}

function HopBoard() {
  const [max, setMax] = useState(10)
  const [at, setAt] = useState<number | null>(0)
  return (
    <>
      <HopLine min={0} max={max} marks={[]} frogAt={at} onTap={(v) => { setAt(v); speak(talTilOrd(v)) }} labelEvery={max <= 20 ? 1 : 10} />
      <div className="board-ctrl">
        <div className="btn-row">
          {[10, 20, 100].map((m) => (
            <button key={m} type="button" className={`chip${max === m ? ' on' : ''}`} onClick={() => { setMax(m); setAt(0) }}>
              0–{m}
            </button>
          ))}
        </div>
        <p className="board-readout">Frøen står på {at ?? 0}. Tryk på tallinjen for at hoppe.</p>
      </div>
    </>
  )
}

function SeesawBoard() {
  const [a, setA] = useState(4)
  const [b, setB] = useState(7)
  const [nums, setNums] = useState(true)
  return (
    <>
      <Seesaw left={a} right={b} showNumbers={nums} sign={a < b ? '<' : a > b ? '>' : '='} />
      <div className="board-ctrl">
        <Stepper label="Venstre" value={a} onChange={setA} min={0} max={99} />
        <Stepper label="Højre" value={b} onChange={setB} min={0} max={99} />
        <label className="switch-row">
          <input type="checkbox" checked={nums} onChange={(e) => setNums(e.target.checked)} /> Vis tal
        </label>
      </div>
    </>
  )
}

function TowersBoard() {
  const [v, setV] = useState([3, 7, 5])
  return (
    <>
      <Towers values={v} labels />
      <div className="board-ctrl">
        {v.map((x, i) => (
          <Stepper key={i} label={`Tårn ${i + 1}`} value={x} min={0} max={10} onChange={(n) => setV((arr) => arr.map((y, j) => (j === i ? n : y)))} />
        ))}
      </div>
    </>
  )
}

function MirrorBoard() {
  const [t, setT] = useState(2)
  const [o, setO] = useState(7)
  const a = t * 10 + o
  const b = o * 10 + t
  return (
    <>
      <Mirror a={a} b={b} />
      <div className="board-ctrl">
        <Stepper label="Tiere" value={t} onChange={setT} min={1} max={9} />
        <Stepper label="Enere" value={o} onChange={setO} min={1} max={9} />
      </div>
      <p className="board-readout">
        {a}: {tiereOgEnere(a)} · {b}: {tiereOgEnere(b)}
      </p>
    </>
  )
}

function PairBoard() {
  const [a, setA] = useState(5)
  const [b, setB] = useState(3)
  const [k, setK] = useState(0)
  return (
    <>
      <PairDance key={k} a={a} b={b} iconA="aeble" iconB="jordbaer" />
      <div className="board-ctrl">
        <Stepper label="Æbler" value={a} onChange={setA} min={1} max={10} />
        <Stepper label="Jordbær" value={b} onChange={setB} min={1} max={10} />
        <button type="button" className="btn btn-soft" onClick={() => setK((x) => x + 1)}>
          <Icon name="play" /> Dans igen
        </button>
      </div>
    </>
  )
}

function ZoomBoard() {
  const [pin, setPin] = useState<Q | null>(null)
  const [range, setRange] = useState<'0-1' | '0-10'>('0-1')
  const [lo, hi] = range === '0-1' ? [q(0), q(1)] : [q(0), q(10)]
  return (
    <>
      <ZoomLine key={range} min={lo} max={hi} interactive pin={{ value: pin, onChange: setPin, resolution: dec(1, 3) }} maxDepth={3} />
      <div className="board-ctrl">
        <div className="btn-row">
          <button type="button" className={`chip${range === '0-1' ? ' on' : ''}`} onClick={() => setRange('0-1')}>0–1</button>
          <button type="button" className={`chip${range === '0-10' ? ' on' : ''}`} onClick={() => setRange('0-10')}>0–10</button>
        </div>
        <p className="board-readout">{pin ? `Markøren: ${formatQ(pin)}` : 'Tryk på et stykke af linjen for at zoome ind. Træk markøren.'}</p>
      </div>
    </>
  )
}

function GridBoard() {
  const [cells, setCells] = useState<boolean[]>(Array(100).fill(false))
  const [pct, setPct] = useState(false)
  const n = cells.filter(Boolean).length
  return (
    <>
      <Grid100 filled={n} cells={cells} onChange={setCells} showPercent={pct} />
      <div className="board-ctrl">
        <label className="switch-row">
          <input type="checkbox" checked={pct} onChange={(e) => setPct(e.target.checked)} /> Vis procent
        </label>
        <button type="button" className="btn btn-ghost" onClick={() => setCells(Array(100).fill(false))}>
          <Icon name="retry" /> Ryd
        </button>
      </div>
    </>
  )
}

function BarBoard() {
  const [cells, setCells] = useState<boolean[]>(Array(10).fill(false))
  return <Bar10 filled={cells.filter(Boolean).length} cells={cells} onChange={setCells} />
}

function PlaceBoard() {
  const [u, setU] = useState(1250)
  return (
    <>
      <PlaceValueBuilder units={u} onChange={setU} wholeDigits={2} places={2} />
      <p className="board-readout tabular">{formatQ(dec(u, 2), { minDecimals: 2 })}</p>
    </>
  )
}

function MoneyBoard() {
  const [ore, setOre] = useState(2375)
  return (
    <>
      <Money ore={ore} />
      <div className="board-ctrl">
        <Stepper label="Kroner" value={Math.floor(ore / 100)} onChange={(k) => setOre(k * 100 + (ore % 100))} min={0} max={200} />
        <Stepper label="Øre" value={ore % 100} onChange={(o) => setOre(Math.floor(ore / 100) * 100 + o)} min={0} max={99} step={5} />
      </div>
    </>
  )
}

function TapeBoard() {
  const [mm, setMm] = useState(47)
  return (
    <>
      <Tape cm={mm / 10} maxCm={10} />
      <div className="board-ctrl">
        <Stepper label="Længde" value={mm} onChange={setMm} min={0} max={100} show={`${formatQ(dec(mm, 1))} cm`} />
      </div>
    </>
  )
}

function DoubleBoard() {
  const [d, setD] = useState(4)
  const [n, setN] = useState(3)
  return (
    <>
      <DoubleLine max={2} denominator={d} marks={[{ value: q(n, d), tone: 'a' }]} />
      <div className="board-ctrl">
        <Stepper label="Nævner" value={d} onChange={(x) => { setD(x); setN(Math.min(n, 2 * x)) }} min={2} max={10} />
        <Stepper label="Tæller" value={n} onChange={setN} min={0} max={2 * d} />
      </div>
    </>
  )
}

function FractionBoard() {
  const [shape, setShape] = useState<'pizza' | 'bar' | 'line'>('pizza')
  const [d, setD] = useState(4)
  const [n, setN] = useState(3)
  return (
    <>
      <FractionShape shape={shape} n={n} d={d} />
      <p className="board-readout tabular">
        {n}/{d}
        {(() => {
          const v = q(n, d)
          return ` = ${formatQ(v)}`
        })()}
      </p>
      <div className="board-ctrl">
        <div className="btn-row">
          {(['pizza', 'bar', 'line'] as const).map((s) => (
            <button key={s} type="button" className={`chip${shape === s ? ' on' : ''}`} onClick={() => setShape(s)}>
              {s === 'pizza' ? 'Pizza' : s === 'bar' ? 'Stang' : 'Tallinje'}
            </button>
          ))}
        </div>
        <Stepper label="Nævner" value={d} onChange={(x) => { setD(x); setN(Math.min(n, x)) }} min={1} max={12} />
        <Stepper label="Tæller" value={n} onChange={setN} min={0} max={d} />
      </div>
    </>
  )
}

function WallBoard() {
  const [hl, setHl] = useState<{ d: number; n: number; tone?: 'a' | 'b' }[]>([])
  const [dec_, setDec] = useState(false)
  return (
    <>
      <FractionWall
        rows={[1, 2, 3, 4, 5, 6, 8, 10, 12]}
        highlight={hl}
        showDecimals={dec_}
        halfLine
        onToggle={(d, i) =>
          setHl((h) => {
            const cnt = h.find((x) => x.d === d)?.n ?? 0
            const next = i + 1 === cnt ? i : i + 1
            return [...h.filter((x) => x.d !== d), ...(next > 0 ? [{ d, n: next, tone: 'a' as const }] : [])]
          })
        }
      />
      <div className="board-ctrl">
        <label className="switch-row">
          <input type="checkbox" checked={dec_} onChange={(e) => setDec(e.target.checked)} /> Vis decimaltal
        </label>
        <button type="button" className="btn btn-ghost" onClick={() => setHl([])}>
          <Icon name="retry" /> Ryd
        </button>
      </div>
    </>
  )
}

const TOOLS: { id: string; title: string; world: 'leo' | 'fred'; render: () => ReactNode }[] = [
  { id: 'tierramme', title: 'Tierramme', world: 'leo', render: () => <TenFrameBoard /> },
  { id: 'tiere-enere', title: 'Tiere og enere', world: 'leo', render: () => <TensOnesBoard /> },
  { id: 'hoppelinje', title: 'Hoppende tallinje', world: 'leo', render: () => <HopBoard /> },
  { id: 'vippe', title: 'Vippen', world: 'leo', render: () => <SeesawBoard /> },
  { id: 'taarne', title: 'Klodstårne', world: 'leo', render: () => <TowersBoard /> },
  { id: 'spejl', title: 'Tallet vender', world: 'leo', render: () => <MirrorBoard /> },
  { id: 'pardans', title: 'Pardans', world: 'leo', render: () => <PairBoard /> },
  { id: 'zoom', title: 'Zoom-tallinje', world: 'fred', render: () => <ZoomBoard /> },
  { id: 'hundrede', title: 'Hundredekvadrat', world: 'fred', render: () => <GridBoard /> },
  { id: 'tistang', title: 'Tiendedels-stang', world: 'fred', render: () => <BarBoard /> },
  { id: 'position', title: 'Positionstavle', world: 'fred', render: () => <PlaceBoard /> },
  { id: 'penge', title: 'Penge', world: 'fred', render: () => <MoneyBoard /> },
  { id: 'maalebaand', title: 'Målebånd', world: 'fred', render: () => <TapeBoard /> },
  { id: 'dobbelt', title: 'Dobbelt-tallinje', world: 'fred', render: () => <DoubleBoard /> },
  { id: 'broek', title: 'Brøkfigurer', world: 'fred', render: () => <FractionBoard /> },
  { id: 'broekvaeg', title: 'Brøkvæggen', world: 'fred', render: () => <WallBoard /> },
]

export function Board() {
  const [tool, setTool] = useState(TOOLS[0]!.id)
  const [big, setBig] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const t = TOOLS.find((x) => x.id === tool)!
  const full = async (): Promise<void> => {
    const el = stage.current
    if (!el) return
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (el.requestFullscreen) await el.requestFullscreen()
      else setBig((b) => !b)
    } catch {
      setBig((b) => !b) // fx iPhone/ældre iPad: brug "stor visning" i stedet
    }
  }
  return (
    <>
      <h1>Forklar-tavlen</h1>
      <p className="muted">Vælg en figur. Alle kan bruges med tryk og træk – og vises i fuld skærm, når I sidder sammen.</p>
      <div className="board-pick" role="tablist" aria-label="Figurer">
        {(['leo', 'fred'] as const).map((w) => (
          <div key={w} className="board-group">
            <span className="board-group-title">{w === 'leo' ? 'Hvem er størst?' : 'Brøk- og decimalbasen'}</span>
            <div className="btn-row">
              {TOOLS.filter((x) => x.world === w).map((x) => (
                <button key={x.id} type="button" role="tab" aria-selected={tool === x.id} className={`chip${tool === x.id ? ' on' : ''}`} onClick={() => setTool(x.id)}>
                  {x.title}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div ref={stage} className={`board-stage card${big ? ' big' : ''}`} data-world={t.world === 'leo' ? 'smaa-tal' : 'brok-decimal'}>
        <div className="board-stage-head">
          <h2>{t.title}</h2>
          <button type="button" className="btn btn-soft" onClick={() => void full()}>
            <Icon name="expand" /> Fuld skærm
          </button>
        </div>
        <div className="board-body" key={t.id}>
          {t.render()}
        </div>
      </div>
    </>
  )
}
