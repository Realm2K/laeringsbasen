/**
 * Spil: "Ballonerne" – pop ballonen med flest/størst, mindst, eller pop dem i rækkefølge fra mindst til størst.
 * Ingen tidspres: ballonerne svæver roligt på stedet. Et forkert tryk får ballonen til at vrikke, og Hop forklarer.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { createRng, hashSeed, type Rng } from '../core/rng'
import { talTilOrd } from '../core/talord'
import type { MisconceptionId } from '../core/misconceptions'
import { speak } from '../speech/speech'
import { sfx } from '../speech/sound'
import type { GameProps } from '../screens/GameScreen'
import { reverseDigits } from '../generators/util'
import { BALLOON_COLORS, Balloon, DotBadge, NumText } from './art'
import { GameSay, Score, unlocked } from './common'

const ROUNDS = 8
type Ask = 'stoerst' | 'mindst' | 'orden'
type Mode = 'prikker5' | 'prikker10' | 'tal20' | 'tal100'

interface B {
  id: number
  value: number
  color: string
  x: number
  y: number
  popped: boolean
}

const ASKS: Ask[] = ['stoerst', 'stoerst', 'stoerst', 'mindst', 'mindst', 'orden', 'orden', 'orden']

function values(rng: Rng, mode: Mode, n: number): number[] {
  const out = new Set<number>()
  if (mode === 'tal100' && rng.chance(0.5)) {
    // et talpar med samme cifre (fx 38 og 83) – her viser "tieren først" sig
    let a = rng.int(12, 98)
    while (a % 10 === 0 || a % 11 === 0) a = rng.int(12, 98)
    out.add(a)
    out.add(reverseDigits(a))
  }
  const [lo, hi] = mode === 'prikker5' ? [1, 5] : mode === 'prikker10' ? [1, 10] : mode === 'tal20' ? [0, 20] : [10, 99]
  while (out.size < n) out.add(rng.int(lo, hi))
  return rng.shuffle([...out])
}

export default function Ballonerne({ progress, onAttempt, onFinish }: GameProps) {
  const mode: Mode = unlocked(progress, 'l6-tieren-foerst') ? 'tal100' : unlocked(progress, 'l4-tallinje') || unlocked(progress, 'l5-teen') ? 'tal20' : unlocked(progress, 'l2-flest10') ? 'prikker10' : 'prikker5'
  const skill = mode === 'tal100' ? 'l6-tieren-foerst' : mode === 'tal20' ? 'l4-tallinje' : mode === 'prikker10' ? 'l2-flest10' : 'l1-flest5'
  const dots = mode === 'prikker5' || mode === 'prikker10'
  const rng = useMemo(() => createRng(hashSeed('bal', Date.now())), [])
  const [round, setRound] = useState(0)
  const ask = ASKS[round] ?? 'stoerst'
  const make = (r: number): B[] => {
    const n = ASKS[r] === 'orden' ? (r === ROUNDS - 1 ? 4 : 3) : 3
    const vs = values(rng, mode, n)
    const colors = rng.shuffle(BALLOON_COLORS)
    return vs.map((v, i) => ({ id: r * 10 + i, value: v, color: colors[i % colors.length]!, x: ((i + 0.5) / n) * 100, y: rng.int(0, 2) * 7, popped: false }))
  }
  const [balloons, setBalloons] = useState<B[]>(() => make(0))
  const [wiggle, setWiggle] = useState<number | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [good, setGood] = useState(0)
  const [missed, setMissed] = useState(false)
  const [done, setDone] = useState(false)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const word = dots ? { stoerst: 'flest prikker', mindst: 'færrest prikker' } : { stoerst: 'det største tal', mindst: 'det mindste tal' }
  const askText = ask === 'orden' ? (dots ? 'Pop dem i rækkefølge: færrest prikker først' : 'Pop dem i rækkefølge: mindste tal først') : `Pop ballonen med ${word[ask]}`
  useEffect(() => {
    const id = window.setTimeout(() => speak(`${askText}.`), 350)
    return () => window.clearTimeout(id)
  }, [round]) // eslint-disable-line react-hooks/exhaustive-deps

  const left = balloons.filter((b) => !b.popped)
  const target = (): B | undefined => {
    if (ask === 'stoerst') return [...left].sort((a, b) => b.value - a.value)[0]
    return [...left].sort((a, b) => a.value - b.value)[0]
  }
  const say = (v: number): string => (dots ? `${talTilOrd(v)} ${v === 1 ? 'prik' : 'prikker'}` : talTilOrd(v))

  const misOf = (picked: number, right: number): MisconceptionId => {
    if (right >= 10 && picked >= 10 && reverseDigits(right) === picked) return 'CIFFERVENDING'
    if (right >= 10 && picked >= 10 && Math.floor(right / 10) !== Math.floor(picked / 10)) return 'ENER_FØRST'
    return 'FÆRREST_FLEST'
  }

  const tap = (b: B): void => {
    if (done || b.popped) return
    const t = target()
    if (!t) return
    if (b.value === t.value) {
      sfx.pop()
      const next = balloons.map((x) => (x.id === b.id ? { ...x, popped: true } : x))
      setBalloons(next)
      setMsg(null)
      const finished = ask !== 'orden' || next.every((x) => x.popped)
      if (finished) {
        const ok = !missed
        onAttempt(ok, undefined, skill)
        if (ok) setGood((g) => g + 1)
        setDone(true)
        const stort = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)
        const fixed =
          ask === 'orden'
            ? dots
              ? 'Sådan! Fra færrest til flest.'
              : 'Sådan! Fra mindst til størst.'
            : `Ja! ${stort(say(b.value))} er ${dots ? (ask === 'stoerst' ? 'flest' : 'færrest') : ask === 'stoerst' ? 'størst' : 'mindst'}.`
        setMsg(fixed)
        speak(fixed)
        timers.current.push(
          window.setTimeout(() => {
            if (round + 1 >= ROUNDS) onFinish({ correct: ok ? good + 1 : good, total: ROUNDS, text: `Du poppede ${ROUNDS} runder balloner.` })
            else {
              setRound((r) => r + 1)
              setBalloons(make(round + 1))
              setMissed(false)
              setDone(false)
              setMsg(null)
            }
          }, 1900),
        )
      }
    } else {
      sfx.hmm()
      if (!missed) {
        setMissed(true)
        onAttempt(false, misOf(b.value, t.value), skill)
      }
      setWiggle(b.id)
      timers.current.push(window.setTimeout(() => setWiggle(null), 650))
      const hint =
        ask === 'stoerst'
          ? `Den har ${say(b.value)}. Find en ballon med ${dots ? 'flere' : 'et større tal'}.`
          : `Den har ${say(b.value)}. Find en ballon med ${dots ? 'færre' : 'et mindre tal'}.`
      const tens = !dots && b.value >= 10 && t.value >= 10 && Math.floor(b.value / 10) !== Math.floor(t.value / 10) ? ' Kig på tieren først.' : ''
      setMsg(hint + tens)
      speak(hint + tens)
    }
  }

  return (
    <div className="game bal-game">
      <Score items={[{ label: 'Runde', value: `${round + 1}/${ROUNDS}` }]} />
      <GameSay say={msg ?? askText} mood={done ? 'jubel' : msg ? 'taenker' : 'glad'}>
        {msg ?? askText}
      </GameSay>
      <div className="bal-sky" role="group" aria-label="Balloner">
        <span className="bal-cloud c1" aria-hidden="true" />
        <span className="bal-cloud c2" aria-hidden="true" />
        <span className="bal-cloud c3" aria-hidden="true" />
        {balloons.map((b, i) => (
          <div key={b.id} className="bal-slot" style={{ left: `${b.x}%`, top: `${6 + b.y}%` }}>
            {b.popped ? (
              <span className="bal-burst" aria-hidden="true">
                {Array.from({ length: 10 }, (_, k) => (
                  <i key={k} style={{ background: b.color, transform: `rotate(${k * 36}deg) translateY(-8px)` }} />
                ))}
              </span>
            ) : (
              <button
                type="button"
                className={`bal${wiggle === b.id ? ' wiggle' : ''}`}
                style={{ animationDelay: `${-i * 0.9}s` }}
                onClick={() => tap(b)}
                aria-label={`Ballon med ${dots ? `${b.value} ${b.value === 1 ? 'prik' : 'prikker'}` : b.value}`}
              >
                <Balloon color={b.color} label="">
                  {dots ? <DotBadge count={b.value} /> : <NumText value={b.value} x={60} y={b.value >= 10 ? 82 : 84} size={b.value >= 10 ? 40 : 50} />}
                </Balloon>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
