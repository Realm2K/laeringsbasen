/** Spil: "Gæt mit tal" – svarene "større/mindre" vises på en tallinje, der bliver smallere. */
import { useMemo, useState } from 'react'
import { createRng, hashSeed } from '../core/rng'
import { talTilOrd } from '../core/talord'
import { Frog } from '../components/art'
import { Icon } from '../components/Icon'
import { HopLine } from '../components/manip/leo'
import { PinPad } from '../components/PinPad'
import { SpeakButton } from '../components/SpeakButton'
import { speak } from '../speech/speech'
import { sfx } from '../speech/sound'
import type { GameProps } from '../screens/GameScreen'
import { GameSay, OpponentPick, Score, unlocked } from './common'

const GAMES = 3

export default function GaetMitTal({ progress, onAttempt, onFinish }: GameProps) {
  const max = unlocked(progress, 'l6-tieren-foerst') ? 100 : 20
  const rng = useMemo(() => createRng(hashSeed('gmt', Date.now())), [])
  const [opp, setOpp] = useState<'cpu' | 'mentor' | null>(null)
  const [secret, setSecret] = useState<number | null>(null)
  const [lo, setLo] = useState(0)
  const [hi, setHi] = useState(max)
  const [guesses, setGuesses] = useState<{ v: number; r: 'stoerre' | 'mindre' | 'rigtigt' }[]>([])
  const [game, setGame] = useState(0)
  const [good, setGood] = useState(0)
  const [total, setTotal] = useState(0)
  const found = guesses.some((g) => g.r === 'rigtigt')

  const startGame = (s: number): void => {
    setSecret(s)
    setLo(0)
    setHi(max)
    setGuesses([])
    speak(`Jeg tænker på et tal mellem nul og ${talTilOrd(max)}. Tryk på tallinjen for at gætte.`)
  }

  if (!opp)
    return (
      <div className="game gmt">
        <div className="game-intro">
          <Frog size={90} mood="taenker" />
          <p>Find det hemmelige tal. Du får at vide, om tallet er større eller mindre.</p>
          <SpeakButton text="Find det hemmelige tal. Du får at vide, om tallet er større eller mindre. Hvem tænker på tallet?" big />
        </div>
        <OpponentPick
          leo
          cpuName="Hop tænker"
          onPick={(o) => {
            setOpp(o)
            if (o === 'cpu') startGame(rng.int(1, max - 1))
          }}
        />
      </div>
    )

  if (secret === null)
    return (
      <div className="game gmt">
        <div className="card mentor-secret">
          <p>
            <strong>Til den voksne:</strong> Skriv et hemmeligt tal mellem 0 og {max} (fx 0042 for 42). Barnet må ikke kigge.
          </p>
          <PinPad
            title="Hemmeligt tal"
            onComplete={(p) => {
              const n = Number(p)
              if (n >= 0 && n <= max) startGame(n)
            }}
          />
        </div>
      </div>
    )

  const guess = (v: number): void => {
    if (found) return
    const inside = v >= lo && v <= hi
    setTotal((t) => t + 1)
    if (inside) setGood((g) => g + 1)
    onAttempt(inside, inside ? undefined : 'TALLINJE_RETNING', 'l4-tallinje')
    sfx.hop()
    if (v === secret) {
      setGuesses((g) => [...g, { v, r: 'rigtigt' }])
      sfx.correct()
      speak(`Ja! Tallet var ${talTilOrd(v)}!`)
    } else if (secret > v) {
      setGuesses((g) => [...g, { v, r: 'stoerre' }])
      setLo((l) => Math.max(l, v + 1))
      speak(`Mit tal er større end ${talTilOrd(v)}.${inside ? '' : ' Se på den grønne del af tallinjen.'}`)
    } else {
      setGuesses((g) => [...g, { v, r: 'mindre' }])
      setHi((h) => Math.min(h, v - 1))
      speak(`Mit tal er mindre end ${talTilOrd(v)}.${inside ? '' : ' Se på den grønne del af tallinjen.'}`)
    }
  }

  const last = guesses[guesses.length - 1]
  // ved 0–100 zoomer tallinjen ind, efterhånden som intervallet bliver smallere
  const vmin = max > 20 && !found ? Math.max(0, lo - 2) : 0
  const vmax = max > 20 && !found ? Math.min(max, hi + 2) : max
  const vspan = Math.max(1, vmax - vmin)
  const le = vspan > 40 ? 10 : vspan > 20 ? 5 : 1
  const sayText = found
    ? `Ja! Tallet var ${talTilOrd(secret)}!`
    : last
      ? `Mit tal er ${last.r === 'stoerre' ? 'større' : 'mindre'} end ${talTilOrd(last.v)}.`
      : 'Tryk på et tal på tallinjen.'
  return (
    <div className="game gmt">
      <Score items={[{ label: 'Spil', value: `${game + 1}/${GAMES}` }, { label: 'Gæt', value: guesses.length }]} />
      <GameSay mood={found ? 'jubel' : last ? 'taenker' : 'glad'} say={sayText}>
        {found ? (
          <>Fundet! Tallet var <span className="tabular">{secret}</span></>
        ) : last ? (
          <span className={`gmt-answer ${last.r}`}>
            <Icon name={last.r === 'stoerre' ? 'next' : 'back'} size={36} />
            {last.r === 'stoerre' ? 'Større end' : 'Mindre end'} <span className="tabular">{last.v}</span>
          </span>
        ) : (
          'Tryk på et tal på tallinjen'
        )}
      </GameSay>
      <div className="gmt-line">
        {!found && (
          <p className="gmt-range" aria-live="polite">
            Tallet er mellem <strong className="tabular">{lo}</strong> og <strong className="tabular">{hi}</strong>
          </p>
        )}
        <HopLine
          min={vmin}
          max={vmax}
          labelEvery={le}
          range={found ? undefined : { lo, hi }}
          marks={guesses.filter((g) => g.v >= vmin && g.v <= vmax).map((g) => ({ value: g.v, tone: g.r === 'rigtigt' ? ('ok' as const) : ('b' as const) }))}
          frogAt={last && last.v >= vmin && last.v <= vmax ? last.v : null}
          onTap={found ? undefined : guess}
        />
      </div>
      {found && (
        <div className="center anim-pop">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => {
              if (game + 1 >= GAMES) onFinish({ correct: good, total: Math.max(total, 1), text: `Du fandt ${GAMES} hemmelige tal.` })
              else {
                setGame((g) => g + 1)
                if (opp === 'cpu') startGame(rng.int(1, max - 1))
                else setSecret(null)
              }
            }}
            autoFocus
            aria-label="Næste spil"
          >
            <Icon name="next" />
          </button>
        </div>
      )}
    </div>
  )
}
