/**
 * Spil: "Krokodillen" – krokodillen spiser altid den største portion. Barnet trykker på den tallerken,
 * krokodillen skal spise; den åbne mund bliver til tegnet < eller >. Lige mange: munden lukkes (=).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { createRng, hashSeed, type Rng } from '../core/rng'
import { talTilOrd } from '../core/talord'
import type { MisconceptionId } from '../core/misconceptions'
import { Icon } from '../components/Icon'
import { Numeral, Objects } from '../components/manip/leo'
import { speak } from '../speech/speech'
import { sfx } from '../speech/sound'
import type { GameProps } from '../screens/GameScreen'
import { reverseDigits } from '../generators/util'
import { Crocodile } from './art'
import { GameSay, Score, unlocked } from './common'

const ROUNDS = 8
type Mode = 'fisk' | 'tal20' | 'tal100'
type Side = 'left' | 'right'

function pair(rng: Rng, mode: Mode, round: number): [number, number] {
  if (rng.chance(round < 2 ? 0 : 0.15)) {
    const v = mode === 'fisk' ? rng.int(2, 8) : mode === 'tal20' ? rng.int(3, 19) : rng.int(12, 89)
    return [v, v]
  }
  if (mode === 'tal100' && rng.chance(0.4)) {
    let a = rng.int(12, 98)
    while (a % 10 === 0 || a % 11 === 0) a = rng.int(12, 98)
    return rng.chance(0.5) ? [a, reverseDigits(a)] : [reverseDigits(a), a]
  }
  const [lo, hi] = mode === 'fisk' ? [1, 10] : mode === 'tal20' ? [0, 20] : [10, 99]
  const minDiff = mode === 'fisk' && round < 3 ? 3 : 1
  let a = rng.int(lo, hi)
  let b = rng.int(lo, hi)
  while (Math.abs(a - b) < minDiff) b = rng.int(lo, hi)
  return [a, b]
}

export default function Krokodillen({ progress, onAttempt, onFinish }: GameProps) {
  const mode: Mode = unlocked(progress, 'l6-tieren-foerst') ? 'tal100' : unlocked(progress, 'l4-tallinje') || unlocked(progress, 'l5-teen') ? 'tal20' : 'fisk'
  const skill = unlocked(progress, 'l7-tegn') ? 'l7-tegn' : mode === 'tal100' ? 'l6-tieren-foerst' : mode === 'tal20' ? 'l4-tallinje' : 'l2-flest10'
  const rng = useMemo(() => createRng(hashSeed('kro', Date.now())), [])
  const [round, setRound] = useState(0)
  const [[a, b], setPair] = useState<[number, number]>(() => pair(rng, mode, 0))
  const [facing, setFacing] = useState<Side>(() => (rng.chance(0.5) ? 'left' : 'right'))
  const [open, setOpen] = useState(0)
  const [mood, setMood] = useState<'glad' | 'hmm'>('glad')
  const [chomp, setChomp] = useState(false)
  const [solved, setSolved] = useState(false)
  const [missed, setMissed] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [good, setGood] = useState(0)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])
  const fish = mode === 'fisk'
  const ask = fish ? 'Krokodillen spiser altid den tallerken med flest fisk. Hvilken skal den spise?' : 'Krokodillen spiser altid det største tal. Hvilket skal den spise?'
  const askShort = fish ? 'Hvilken tallerken skal krokodillen spise?' : 'Hvilket tal skal krokodillen spise?'
  useEffect(() => {
    const id = window.setTimeout(() => speak(round === 0 ? ask : askShort), 350)
    return () => window.clearTimeout(id)
  }, [round]) // eslint-disable-line react-hooks/exhaustive-deps

  const right: Side | 'same' = a > b ? 'left' : a < b ? 'right' : 'same'
  const sign = a > b ? '>' : a < b ? '<' : '='
  const signWord = a > b ? 'større end' : a < b ? 'mindre end' : 'lig med'
  const later = (fn: () => void, ms: number): void => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const misOf = (): MisconceptionId => {
    if (a >= 10 && b >= 10 && reverseDigits(a) === b) return 'CIFFERVENDING'
    if (a >= 10 && b >= 10 && Math.floor(a / 10) !== Math.floor(b / 10)) return 'ENER_FØRST'
    return 'STØRST_SYMBOL'
  }
  const n = (v: number): string => (fish ? `${talTilOrd(v)} fisk` : talTilOrd(v))

  const choose = (c: Side | 'same'): void => {
    if (solved) return
    if (c !== 'same') setFacing(c)
    if (c === right) {
      if (!missed) setGood((g) => g + 1)
      onAttempt(!missed, undefined, skill)
      setSolved(true)
      setMood('glad')
      if (c === 'same') {
        setOpen(0)
        sfx.correct()
        const t = `Lige mange! ${stor(n(a))} er lig med ${n(b)}. Krokodillen lukker munden.`
        setMsg(t)
        speak(t)
        return
      }
      setOpen(1)
      later(() => {
        setChomp(true)
        sfx.chomp()
      }, 380)
      later(() => setChomp(false), 1300)
      const t = `Nam! ${stor(n(a))} er ${signWord} ${n(b)}. Munden åbner sig mod det største.`
      setMsg(t)
      speak(t)
      return
    }
    sfx.hmm()
    if (!missed) {
      setMissed(true)
      onAttempt(false, misOf(), skill)
    }
    setMood('hmm')
    if (c === 'same') {
      setOpen(0)
      const t = fish ? 'Der er ikke lige mange fisk. Sæt dem i par med fingeren.' : `${stor(talTilOrd(a))} og ${talTilOrd(b)} er ikke lige store. Hvilket er størst?`
      setMsg(t)
      speak(t)
    } else {
      setOpen(0.45)
      const mine = c === 'left' ? a : b
      const other = c === 'left' ? b : a
      const tens = !fish && mine >= 10 && other >= 10 && Math.floor(mine / 10) !== Math.floor(other / 10) ? ' Kig på tieren først.' : ''
      const t = right === 'same' ? `Hmm. Der er lige mange. Tryk på lighedstegnet.` : `Hmm. Der er ${fish ? 'flere fisk' : 'et større tal'} på den anden tallerken.${tens}`
      setMsg(t)
      speak(t)
      later(() => {
        setOpen(0)
        setMood('glad')
      }, 1400)
    }
  }

  const next = (): void => {
    if (round + 1 >= ROUNDS) {
      onFinish({ correct: good, total: ROUNDS, text: `Krokodillen er mæt! Du hjalp den ${ROUNDS} gange.` })
      return
    }
    setRound((r) => r + 1)
    setPair(pair(rng, mode, round + 1))
    setSolved(false)
    setMissed(false)
    setOpen(0)
    setMood('glad')
    setMsg(null)
  }

  const plate = (side: Side, v: number) => (
    <button type="button" className={`croc-plate${solved && side === facing && right !== 'same' ? ' eaten' : ''}`} onClick={() => choose(side)} disabled={solved} aria-label={fish ? `${v} fisk` : `Tallet ${v}`}>
      {fish ? <Objects count={v} icon="fisk" /> : <Numeral value={v} colorDigits={v >= 10} />}
    </button>
  )

  return (
    <div className="game croc-game">
      <Score items={[{ label: 'Runde', value: `${round + 1}/${ROUNDS}` }]} />
      <GameSay say={msg ?? askShort} mood={solved ? 'jubel' : msg ? 'taenker' : 'glad'}>
        {msg ?? askShort}
      </GameSay>
      <div className="croc-stage">
        {plate('left', a)}
        <div className="croc-mid">
          <Crocodile facing={facing} open={open} mood={mood} className={chomp ? 'chomp' : ''} />
          {solved ? (
            <>
              <div className="croc-sentence anim-pop" aria-label={`${a} ${signWord} ${b}`}>
                <span className="tabular">{a}</span>
                <span className="croc-sign">{sign}</span>
                <span className="tabular">{b}</span>
              </div>
              <button type="button" className="btn btn-primary btn-lg anim-pop croc-next" onClick={next} autoFocus aria-label="Næste">
                <Icon name="next" />
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-soft croc-equal" onClick={() => choose('same')} aria-label="Lige mange">
              <span className="croc-eq" aria-hidden="true">
                =
              </span>
              <span>Lige</span>
            </button>
          )}
        </div>
        {plate('right', b)}
      </div>
    </div>
  )
}

function stor(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1)
}
