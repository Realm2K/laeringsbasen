/** Spil: "Hvem bor længst henne?" – dyr flytter ind i husene på talgaden. Tryk på dyret, tryk på huset (eller træk). */
import { useMemo, useState } from 'react'
import { createRng, hashSeed } from '../core/rng'
import { talTilOrd } from '../core/talord'
import { Avatar, Frog } from '../components/art'
import { Icon } from '../components/Icon'
import { SpeakButton } from '../components/SpeakButton'
import { speak } from '../speech/speech'
import { sfx } from '../speech/sound'
import type { AvatarId } from '../storage/schema'
import type { GameProps } from '../screens/GameScreen'
import { Score } from './common'

const ROUNDS = 3
const ANIMALS: { id: AvatarId; navn: string }[] = [
  { id: 'raev', navn: 'Ræven' },
  { id: 'kat', navn: 'Katten' },
  { id: 'ugle', navn: 'Uglen' },
  { id: 'pindsvin', navn: 'Pindsvinet' },
  { id: 'hval', navn: 'Hvalen' },
  { id: 'drage', navn: 'Dragen' },
]

interface Animal {
  id: AvatarId
  navn: string
  n: number
  house: number | null
}

export default function Talgaden({ progress, onAttempt, onFinish }: GameProps) {
  const rng = useMemo(() => createRng(hashSeed('tg', Date.now())), [])
  const high = (progress.skills['l4-tallinje']?.level ?? 1) >= 2
  const [round, setRound] = useState(0)
  const start = high && round > 0 ? 10 : 0
  const makeAnimals = (st: number): Animal[] => {
    const nums = new Set<number>()
    while (nums.size < 4) nums.add(rng.int(st, st + 10))
    const pick = rng.shuffle(ANIMALS).slice(0, 4)
    return [...nums].map((n, i) => ({ ...pick[i]!, n, house: null }))
  }
  const [animals, setAnimals] = useState<Animal[]>(() => makeAnimals(0))
  const [sel, setSel] = useState<number | null>(null)
  const [phase, setPhase] = useState<'move' | 'ask' | 'done'>('move')
  const [good, setGood] = useState(0)
  const [total, setTotal] = useState(0)
  const [msg, setMsg] = useState('Tryk på et dyr og så på dets hus.')

  const allIn = animals.every((a) => a.house !== null)

  const moveTo = (house: number): void => {
    if (sel === null || phase !== 'move') return
    const a = animals[sel]!
    const ok = house === a.n
    setTotal((t) => t + 1)
    onAttempt(ok, ok ? undefined : Math.abs(house - a.n) === 1 ? 'ET_FOR_MEGET' : 'TALLINJE_RETNING', 'l4-tallinje')
    if (ok) {
      setGood((g) => g + 1)
      sfx.hop()
      const next = animals.map((x, i) => (i === sel ? { ...x, house } : x))
      setAnimals(next)
      setSel(null)
      const t = `${a.navn} bor i hus ${talTilOrd(house)}.`
      setMsg(t)
      speak(t)
      if (next.every((x) => x.house !== null)) {
        setPhase('ask')
        window.setTimeout(() => speak('Hvem bor længst henne ad gaden?'), 1300)
      }
    } else {
      const t = `Det er hus ${talTilOrd(house)}. ${a.navn} skal bo i hus ${talTilOrd(a.n)}. Tæl fra ${talTilOrd(start)}.`
      setMsg(t)
      speak(t)
      sfx.hmm()
    }
  }

  const askAnswer = (i: number): void => {
    const far = Math.max(...animals.map((a) => a.n))
    const ok = animals[i]!.n === far
    setTotal((t) => t + 1)
    onAttempt(ok, ok ? undefined : 'TALLINJE_RETNING', 'l4-tallinje')
    if (ok) {
      setGood((g) => g + 1)
      sfx.correct()
      speak(`Ja! ${animals[i]!.navn} bor længst henne, i hus ${talTilOrd(far)}. Det største tal bor længst til højre.`)
      setPhase('done')
    } else {
      speak(`${animals[i]!.navn} bor i hus ${talTilOrd(animals[i]!.n)}. Kig længere til højre.`)
    }
  }

  const houses = Array.from({ length: 11 }, (_, i) => start + i)
  return (
    <div className="game tg">
      <Score items={[{ label: 'Runde', value: `${round + 1}/${ROUNDS}` }]} />
      <div className="tg-msg" aria-live="polite">
        <Frog size={56} mood={phase === 'done' ? 'jubel' : 'glad'} /> <span>{phase === 'ask' ? 'Hvem bor længst henne?' : msg}</span>
        <SpeakButton text={phase === 'ask' ? 'Hvem bor længst henne ad gaden?' : msg} />
      </div>
      <div className="tg-street" role="group" aria-label="Talgaden">
        {houses.map((h) => {
          const who = animals.find((a) => a.house === h)
          return (
            <button type="button" key={h} className={`tg-house${sel !== null ? ' armed' : ''}`} onClick={() => moveTo(h)} aria-label={`Hus ${h}${who ? `, her bor ${who.navn}` : ''}`}>
              <span className="tg-roof" aria-hidden="true" />
              <span className="tg-body">
                {who ? (
                  <span
                    className={phase === 'ask' ? 'tg-pick' : ''}
                    onClick={(e) => {
                      if (phase === 'ask') {
                        e.stopPropagation()
                        askAnswer(animals.indexOf(who))
                      }
                    }}
                  >
                    <Avatar id={who.id} size={40} />
                  </span>
                ) : (
                  <span className="tg-door" />
                )}
              </span>
              <span className="tg-num tabular">{h}</span>
            </button>
          )
        })}
      </div>
      {phase === 'ask' && (
        <div className="btn-row tg-ask anim-up">
          {animals.map((a, i) => (
            <button type="button" key={a.id} className="btn btn-lg" onClick={() => askAnswer(i)} aria-label={a.navn}>
              <Avatar id={a.id} size={44} />
            </button>
          ))}
        </div>
      )}
      {phase === 'move' && !allIn && (
        <div className="tg-stop" role="group" aria-label="Dyr der skal flytte ind">
          {animals.map((a, i) =>
            a.house === null ? (
              <button type="button" key={a.id} className={`tg-animal${sel === i ? ' sel' : ''}`} onClick={() => (setSel(i), speak(`${a.navn} skal bo i hus ${talTilOrd(a.n)}.`))} aria-pressed={sel === i} aria-label={`${a.navn}, nummer ${a.n}`}>
                <Avatar id={a.id} size={64} />
                <span className="tg-tag tabular">{a.n}</span>
              </button>
            ) : null,
          )}
        </div>
      )}
      {phase === 'done' && (
        <div className="center anim-pop">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            autoFocus
            aria-label="Næste runde"
            onClick={() => {
              if (round + 1 >= ROUNDS) onFinish({ correct: good, total: Math.max(1, total) })
              else {
                const nr = round + 1
                setRound(nr)
                setAnimals(makeAnimals(high ? 10 : 0))
                setPhase('move')
                setMsg('Tryk på et dyr og så på dets hus.')
              }
            }}
          >
            <Icon name="next" />
          </button>
        </div>
      )}
    </div>
  )
}
