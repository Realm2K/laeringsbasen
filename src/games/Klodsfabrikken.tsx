/**
 * Spil: "Klodsfabrikken" – dyrene bestiller et tal; barnet bygger det med blå tierstænger og orange enere
 * (træk eller tryk) og sender pakken af sted. Byttede cifre (26/62) får en "tieren først"-forklaring.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { createRng, hashSeed } from '../core/rng'
import { talTilOrd, tiereOgEnere } from '../core/talord'
import type { MisconceptionId } from '../core/misconceptions'
import { Avatar } from '../components/art'
import { Icon } from '../components/Icon'
import { Numeral } from '../components/manip/leo'
import { TensOnesBuilder } from '../components/manip/TensOnesBuilder'
import { speak } from '../speech/speech'
import { sfx } from '../speech/sound'
import type { AvatarId } from '../storage/schema'
import type { GameProps } from '../screens/GameScreen'
import { reverseDigits } from '../generators/util'
import { GameSay, Score, unlocked } from './common'

const ORDERS = 6
const CUSTOMERS: { id: AvatarId; navn: string }[] = [
  { id: 'raev', navn: 'Ræven' },
  { id: 'kat', navn: 'Katten' },
  { id: 'ugle', navn: 'Uglen' },
  { id: 'pindsvin', navn: 'Pindsvinet' },
  { id: 'hval', navn: 'Hvalen' },
  { id: 'drage', navn: 'Dragen' },
]

export default function Klodsfabrikken({ progress, onAttempt, onFinish }: GameProps) {
  const big = unlocked(progress, 'l6-tieren-foerst')
  const skill = big ? 'l6-tieren-foerst' : 'l5-teen'
  const rng = useMemo(() => createRng(hashSeed('kf', Date.now())), [])
  const orders = useMemo(() => {
    const out: number[] = []
    while (out.length < ORDERS) {
      let v = big ? rng.int(21, 98) : rng.int(11, 20)
      // tal med forskellige cifre, så byttede cifre kan ses
      if (big) while (v % 10 === 0 || v % 11 === 0) v = rng.int(21, 98)
      if (!out.includes(v)) out.push(v)
    }
    return out
  }, [rng, big])
  const customers = useMemo(() => rng.shuffle(CUSTOMERS), [rng])
  const [i, setI] = useState(0)
  const target = orders[i]!
  const who = customers[i % customers.length]!
  const [tens, setTens] = useState(0)
  const [ones, setOnes] = useState(0)
  const [phase, setPhase] = useState<'build' | 'sent'>('build')
  const [msg, setMsg] = useState<string | null>(null)
  const [missed, setMissed] = useState(false)
  const [good, setGood] = useState(0)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const order = `${who.navn} vil have ${talTilOrd(target)}.`
  useEffect(() => {
    const id = window.setTimeout(() => speak(i === 0 ? `Velkommen til klodsfabrikken. ${order} Byg tallet med tiere og enere, og send pakken.` : order), 350)
    return () => window.clearTimeout(id)
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  const send = (): void => {
    const value = tens * 10 + ones
    const wantT = Math.floor(target / 10)
    const wantO = target % 10
    if (value === target && ones >= 10) {
      const t = 'Det er det rigtige antal! Men byt ti enere til én tier, så kan tallet skrives.'
      setMsg(t)
      speak(t)
      sfx.hmm()
      return
    }
    if (tens === wantT && ones === wantO) {
      sfx.whoosh()
      timers.current.push(window.setTimeout(() => sfx.correct(), 300))
      onAttempt(!missed, undefined, skill)
      if (!missed) setGood((g) => g + 1)
      setPhase('sent')
      const t = `Tak! ${stor(tiereOgEnere(target))} er ${talTilOrd(target)}.`
      setMsg(t)
      speak(t)
      return
    }
    sfx.hmm()
    let mis: MisconceptionId | undefined
    let t: string
    if (value === reverseDigits(target) && value !== target) {
      mis = 'CIFFERVENDING'
      t = `Du har bygget ${talTilOrd(value)}. ${stor(talTilOrd(target))} er ${tiereOgEnere(target)}. Tieren først!`
    } else if (value === 0) {
      t = `Læg tierstænger og enere på pladen. ${stor(talTilOrd(target))} er ${tiereOgEnere(target)}.`
    } else if (Math.abs(value - target) === 1) {
      mis = 'ET_FOR_MEGET'
      t = `Du har bygget ${talTilOrd(value)}. Det er én ${value > target ? 'for meget' : 'for lidt'}.`
    } else {
      t = `Du har bygget ${talTilOrd(value)}. Vi skal bruge ${tiereOgEnere(target)}.`
    }
    if (!missed && value !== 0) {
      setMissed(true)
      onAttempt(false, mis, skill)
    }
    setMsg(t)
    speak(t)
  }

  const next = (): void => {
    if (i + 1 >= ORDERS) {
      onFinish({ correct: good, total: ORDERS, text: `Du sendte ${ORDERS} pakker af sted.` })
      return
    }
    setI((x) => x + 1)
    setTens(0)
    setOnes(0)
    setPhase('build')
    setMissed(false)
    setMsg(null)
  }

  return (
    <div className="game kf-game">
      <Score items={[{ label: 'Pakke', value: `${i + 1}/${ORDERS}` }]} />
      <GameSay say={msg ?? order} mood={phase === 'sent' ? 'jubel' : msg ? 'taenker' : 'glad'}>
        {msg ?? 'Byg tallet, og send pakken'}
      </GameSay>
      <div className={`kf-board${phase === 'sent' ? ' is-sent' : ''}`}>
        <div className="kf-order">
          <div className="kf-customer">
            <Avatar id={who.id} size={84} />
            <span className="kf-name">{who.navn}</span>
          </div>
          <div className="kf-ticket" aria-label={`Bestilling: ${target}`}>
            <span className="kf-ticket-label">Bestilling</span>
            <Numeral value={target} colorDigits />
            <span className={`kf-package${phase === 'sent' ? ' sent' : ''}`} aria-hidden="true">
              <span className="kf-box">
                <Icon name="check" size={30} strokeWidth={3} />
              </span>
            </span>
          </div>
        </div>
        <div className="kf-belt" inert={phase === 'sent'}>
          <TensOnesBuilder
            key={i}
            tens={tens}
            ones={ones}
            onChange={(t, o) => {
              setTens(t)
              setOnes(o)
              setMsg(null)
            }}
            speakLive
          />
        </div>
        <div className="kf-actions">
          {phase === 'build' ? (
            <button type="button" className="btn btn-primary btn-lg kf-send" onClick={send} disabled={tens === 0 && ones === 0}>
              Send pakken <Icon name="next" />
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-lg kf-send anim-pop" onClick={next} autoFocus aria-label="Næste bestilling">
              Næste <Icon name="next" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function stor(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1)
}
