/**
 * Spil: "Frøens bro" – læg stenene i vandet fra mindst til størst, så frøen kan hoppe over åen.
 * Træk en sten hen på en plads – eller tryk på den, så lægger den sig på næste ledige plads.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { createRng, hashSeed, type Rng } from '../core/rng'
import { talTilOrd } from '../core/talord'
import type { MisconceptionId } from '../core/misconceptions'
import { Frog } from '../components/art'
import { Icon } from '../components/Icon'
import { speak } from '../speech/speech'
import { sfx } from '../speech/sound'
import { useReducedMotion } from '../components/hooks'
import type { GameProps } from '../screens/GameScreen'
import { reverseDigits } from '../generators/util'
import { GameSay, Score, unlocked } from './common'

const SIZES = [3, 3, 4, 4, 5]
type Mode = 'tal10' | 'tal20' | 'tal100'

interface Stone {
  id: number
  value: number
  slot: number | null
}

function numbers(rng: Rng, mode: Mode, n: number): number[] {
  const out = new Set<number>()
  if (mode === 'tal100' && rng.chance(0.6)) {
    let a = rng.int(12, 98)
    while (a % 10 === 0 || a % 11 === 0) a = rng.int(12, 98)
    out.add(a)
    out.add(reverseDigits(a))
  }
  const [lo, hi] = mode === 'tal10' ? [0, 10] : mode === 'tal20' ? [0, 20] : [10, 99]
  while (out.size < n) out.add(rng.int(lo, hi))
  return [...out]
}

export default function FroeensBro({ progress, onAttempt, onFinish }: GameProps) {
  const mode: Mode = unlocked(progress, 'l6-tieren-foerst') ? 'tal100' : unlocked(progress, 'l4-tallinje') || unlocked(progress, 'l5-teen') ? 'tal20' : 'tal10'
  const skill = mode === 'tal100' ? 'l6-tieren-foerst' : mode === 'tal20' ? 'l4-tallinje' : 'l3-trappe'
  const reduced = useReducedMotion()
  const rng = useMemo(() => createRng(hashSeed('bro', Date.now())), [])
  const [round, setRound] = useState(0)
  const make = (r: number): Stone[] => rng.shuffle(numbers(rng, mode, SIZES[r] ?? 3)).map((v, i) => ({ id: r * 10 + i, value: v, slot: null }))
  const [stones, setStones] = useState<Stone[]>(() => make(0))
  const sorted = useMemo(() => [...stones].map((s) => s.value).sort((x, y) => x - y), [stones])
  const n = stones.length
  const [frog, setFrog] = useState(-1)
  const [phase, setPhase] = useState<'build' | 'hop' | 'over'>('build')
  const [wobble, setWobble] = useState<number | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [missed, setMissed] = useState(false)
  const [good, setGood] = useState(0)
  const [drag, setDrag] = useState<{ id: number; x: number; y: number; sx: number; sy: number; moved: boolean } | null>(null)
  const slotRefs = useRef<(HTMLDivElement | null)[]>([])
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const ask = 'Byg en bro til frøen. Læg stenene fra mindst til størst.'
  useEffect(() => {
    const id = window.setTimeout(() => speak(round === 0 ? `${ask} Den mindste sten skal ligge først.` : ask), 350)
    return () => window.clearTimeout(id)
  }, [round]) // eslint-disable-line react-hooks/exhaustive-deps

  const later = (fn: () => void, ms: number): void => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const hopAcross = (): void => {
    setPhase('hop')
    const steps = n + 1
    const dt = reduced ? 120 : 480
    for (let i = 0; i <= steps; i++) {
      later(() => {
        setFrog(i)
        if (i <= n) sfx.hop()
        if (i === steps) {
          sfx.correct()
          setPhase('over')
          const t = 'Hop kom over åen! Fra mindst til størst.'
          setMsg(t)
          speak(t)
        }
      }, 300 + i * dt)
    }
  }

  const place = (st: Stone, slot: number): void => {
    if (phase !== 'build' || st.slot !== null) return
    const want = sorted[slot]
    if (st.value === want) {
      sfx.place()
      const next = stones.map((s) => (s.id === st.id ? { ...s, slot } : s))
      setStones(next)
      setMsg(null)
      if (next.every((s) => s.slot !== null)) {
        const ok = !missed
        onAttempt(ok, undefined, skill)
        if (ok) setGood((g) => g + 1)
        hopAcross()
      }
      return
    }
    sfx.hmm()
    let mis: MisconceptionId | undefined
    if (want !== undefined && st.value >= 10 && want >= 10) {
      if (reverseDigits(st.value) === want) mis = 'CIFFERVENDING'
      else if (Math.floor(st.value / 10) !== Math.floor(want / 10)) mis = 'ENER_FØRST'
    }
    if (!missed) {
      setMissed(true)
      onAttempt(false, mis, skill)
    }
    setWobble(st.id)
    later(() => setWobble(null), 650)
    const free = stones.filter((s) => s.slot === null && s.id !== st.id).map((s) => s.value)
    const smaller = want !== undefined && want < st.value
    const t =
      slot === 0 || stones.every((s) => s.slot === null || s.slot < slot)
        ? `${stor(talTilOrd(st.value))} er ikke den mindste. ${smaller ? 'Find et mindre tal.' : 'Find et større tal.'}${mis ? ' Kig på tieren først.' : ''}`
        : `${stor(talTilOrd(st.value))} skal ikke ligge her. ${smaller ? 'Her skal et mindre tal ligge.' : 'Her skal et større tal ligge.'}${free.length && mis ? ' Kig på tieren først.' : ''}`
    setMsg(t)
    speak(t)
  }

  const nextFree = (): number => {
    for (let i = 0; i < n; i++) if (!stones.some((s) => s.slot === i)) return i
    return -1
  }

  const onDown = (st: Stone) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (phase !== 'build') return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag({ id: st.id, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false })
  }
  const onMove = (e: React.PointerEvent<HTMLButtonElement>): void => {
    if (!drag) return
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moved: drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 10 })
  }
  const onUp = (st: Stone) => (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag
    setDrag(null)
    if (!d || d.id !== st.id) return
    if (!d.moved) {
      const f = nextFree()
      if (f >= 0) place(st, f)
      return
    }
    const hit = slotRefs.current.findIndex((el) => {
      if (!el) return false
      const r = el.getBoundingClientRect()
      const pad = 24
      return e.clientX >= r.left - pad && e.clientX <= r.right + pad && e.clientY >= r.top - pad && e.clientY <= r.bottom + pad
    })
    if (hit >= 0 && !stones.some((x) => x.slot === hit)) place(st, hit)
  }

  const next = (): void => {
    if (round + 1 >= SIZES.length) {
      onFinish({ correct: good, total: SIZES.length, text: `Du byggede ${SIZES.length} broer til frøen.` })
      return
    }
    setRound((r) => r + 1)
    setStones(make(round + 1))
    setFrog(-1)
    setPhase('build')
    setMissed(false)
    setMsg(null)
  }

  const xOf = (i: number): number => (i < 0 ? 7 : i >= n ? 93 : 20 + (i * 60) / Math.max(1, n - 1))
  const dragged = drag ? stones.find((s) => s.id === drag.id) : undefined

  return (
    <div className="game bro-game">
      <Score items={[{ label: 'Bro', value: `${round + 1}/${SIZES.length}` }]} />
      <GameSay say={msg ?? ask} mood={phase === 'over' ? 'jubel' : msg ? 'taenker' : 'glad'}>
        {msg ?? 'Læg stenene fra mindst til størst'}
      </GameSay>
      <div className="bro-scene" role="group" aria-label="Åen med pladser til sten">
        <span className="bro-bank left" aria-hidden="true" />
        <span className="bro-bank right" aria-hidden="true" />
        <span className="bro-flag" aria-hidden="true" />
        <span className="bro-dir" aria-hidden="true">
          <span>mindst</span>
          <Icon name="next" size={18} />
          <span>størst</span>
        </span>
        {Array.from({ length: n }, (_, i) => {
          const st = stones.find((s) => s.slot === i)
          return (
            <div key={i} ref={(el) => void (slotRefs.current[i] = el)} className={`bro-slot${st ? ' filled' : ''}`} style={{ left: `${xOf(i)}%` }} aria-label={st ? `Plads ${i + 1}: ${st.value}` : `Plads ${i + 1}: tom`}>
              {st && <StoneFace value={st.value} />}
            </div>
          )
        })}
        <div className={`bro-frog${phase === 'hop' ? ' hopping' : ''}`} style={{ left: `${xOf(frog)}%` }} aria-hidden="true">
          <Frog size={76} mood={phase === 'over' ? 'jubel' : 'glad'} />
        </div>
      </div>
      {phase === 'build' ? (
        <div className="bro-tray" role="group" aria-label="Sten">
          {stones.map((st) =>
            st.slot === null ? (
              <button
                type="button"
                key={st.id}
                className={`bro-stone${wobble === st.id ? ' wiggle' : ''}${drag?.id === st.id && drag.moved ? ' lifted' : ''}`}
                onPointerDown={onDown(st)}
                onPointerMove={onMove}
                onPointerUp={onUp(st)}
                onPointerCancel={() => setDrag(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    const f = nextFree()
                    if (f >= 0) place(st, f)
                  }
                }}
                aria-label={`Sten med ${st.value}`}
              >
                <StoneFace value={st.value} />
              </button>
            ) : (
              <span key={st.id} className="bro-stone-gap" aria-hidden="true" />
            ),
          )}
        </div>
      ) : phase === 'over' ? (
        <div className="center anim-pop">
          <button type="button" className="btn btn-primary btn-lg" onClick={next} autoFocus aria-label="Næste bro">
            <Icon name="next" />
          </button>
        </div>
      ) : (
        <div className="bro-tray" aria-hidden="true" />
      )}
      {drag && dragged && drag.moved && (
        <div className="drag-ghost bro-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <StoneFace value={dragged.value} />
        </div>
      )}
    </div>
  )
}

function StoneFace({ value }: { value: number }) {
  const s = String(value)
  return (
    <span className="stone-face">
      {s.length === 2 ? (
        <>
          <span className="tens-digit">{s[0]}</span>
          <span className="ones-digit">{s[1]}</span>
        </>
      ) : (
        <span>{s}</span>
      )}
    </span>
  )
}

function stor(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1)
}
