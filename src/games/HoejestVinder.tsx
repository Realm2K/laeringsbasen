/** Spil: "Højest vinder" – begge trækker et kort; barnet siger, hvem der vinder; vippen viser det. */
import { useMemo, useState } from 'react'
import { createRng, hashSeed } from '../core/rng'
import { talTilOrd } from '../core/talord'
import { Avatar, Frog } from '../components/art'
import { Icon } from '../components/Icon'
import { Numeral, Seesaw, TensOnesPic } from '../components/manip/leo'
import { SpeakButton } from '../components/SpeakButton'
import { speak } from '../speech/speech'
import { sfx } from '../speech/sound'
import type { GameProps } from '../screens/GameScreen'
import { OpponentPick, Score, unlocked } from './common'
import { reverseDigits } from '../generators/util'

const ROUNDS = 6

export default function HoejestVinder({ profile, progress, onAttempt, onFinish }: GameProps) {
  const two = unlocked(progress, 'l6-tieren-foerst')
  const rng = useMemo(() => createRng(hashSeed('hv', Date.now())), [])
  const [opp, setOpp] = useState<'cpu' | 'mentor' | null>(null)
  const [round, setRound] = useState(0)
  const [cards, setCards] = useState<[number, number] | null>(null)
  const [answer, setAnswer] = useState<null | 'me' | 'them' | 'same'>(null)
  const [mine, setMine] = useState(0)
  const [theirs, setTheirs] = useState(0)
  const [correct, setCorrect] = useState(0)
  const oppName = opp === 'mentor' ? 'Min voksne' : 'Hop'

  const draw = (): void => {
    let a: number
    let b: number
    if (two) {
      if (rng.chance(0.3)) {
        a = rng.int(12, 98)
        while (a % 10 === 0 || a % 11 === 0) a = rng.int(12, 98)
        b = reverseDigits(a)
      } else {
        a = rng.int(10, 99)
        b = rng.int(10, 99)
      }
    } else {
      a = rng.int(0, 20)
      b = rng.int(0, 20)
    }
    if (rng.chance(0.08)) b = a
    setCards([a, b])
    setAnswer(null)
    sfx.tap()
    speak(`Du har ${talTilOrd(a)}. ${oppName} har ${talTilOrd(b)}. Hvem vinder?`)
  }

  if (!opp)
    return (
      <div className="game hv">
        <div className="game-intro">
          <Frog size={90} />
          <p>Træk et kort hver. Det højeste kort vinder. Vippen viser, hvem der vinder.</p>
          <SpeakButton text="Træk et kort hver. Det højeste kort vinder. Vippen viser, hvem der vinder. Hvem spiller du mod?" big />
        </div>
        <OpponentPick leo onPick={setOpp} cpuName="Frøen Hop" />
      </div>
    )

  const choose = (c: 'me' | 'them' | 'same'): void => {
    if (!cards || answer) return
    const [a, b] = cards
    const right = a > b ? 'me' : a < b ? 'them' : 'same'
    const ok = c === right
    const mis = ok ? undefined : reverseDigits(a) === b ? 'CIFFERVENDING' : Math.floor(a / 10) !== Math.floor(b / 10) && (c === 'me' ? a % 10 > b % 10 : b % 10 > a % 10) ? 'ENER_FØRST' : 'FÆRREST_FLEST'
    onAttempt(ok, mis, two ? 'l6-tieren-foerst' : 'l4-tallinje')
    if (ok) setCorrect((x) => x + 1)
    if (right === 'me') setMine((x) => x + 1)
    if (right === 'them') setTheirs((x) => x + 1)
    setAnswer(c)
    if (ok) sfx.correct()
    const who = right === 'me' ? 'Du vinder kortet!' : right === 'them' ? `${oppName} vinder kortet.` : 'Lige! Vippen er i balance.'
    speak(`${ok ? 'Ja!' : 'Se vippen.'} ${who} ${two && right !== 'same' ? 'Tieren først!' : ''}`)
  }

  const next = (): void => {
    if (round + 1 >= ROUNDS) onFinish({ correct, total: ROUNDS, text: `Du samlede ${mine} kort. Du sagde rigtigt ${correct} af ${ROUNDS} gange.` })
    else {
      setRound((r) => r + 1)
      setCards(null)
      setAnswer(null)
    }
  }

  return (
    <div className="game hv">
      <Score items={[{ label: 'Runde', value: `${round + 1}/${ROUNDS}` }, { label: 'Dine kort', value: mine }, { label: `${oppName}s kort`, value: theirs }]} />
      {!cards ? (
        <>
          <div className="hv-cards">
            {(['Dig', oppName] as const).map((who) => (
              <div key={who} className="hv-card back" aria-hidden="true">
                <span className="hv-who">{who}</span>
                <span className="hv-back" />
              </div>
            ))}
          </div>
          <div className="center game-center">
            <button type="button" className="btn btn-primary btn-lg draw-btn" onClick={draw} autoFocus>
              <Icon name="cards" /> Træk kort
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="hv-cards">
            <div className="hv-card me">
              <span className="hv-who">Dig</span>
              <Numeral value={cards[0]} colorDigits={cards[0] >= 10} />
              <TensOnesPic value={cards[0]} />
            </div>
            <div className="hv-card them">
              <span className="hv-who">{oppName}</span>
              <Numeral value={cards[1]} colorDigits={cards[1] >= 10} />
              <TensOnesPic value={cards[1]} />
            </div>
          </div>
          {answer && <Seesaw left={cards[0]} right={cards[1]} sign={cards[0] > cards[1] ? '>' : cards[0] < cards[1] ? '<' : '='} />}
          {!answer ? (
            <div className="btn-row hv-choose">
              <button type="button" className="btn btn-lg hv-pick" onClick={() => choose('me')} aria-label="Jeg vinder">
                <Avatar id={profile.avatar} size={56} />
                <Icon name="trophy" />
                <span>Jeg vinder</span>
              </button>
              <button type="button" className="btn btn-lg hv-pick" onClick={() => choose('same')} aria-label="Lige store">
                <span className="hv-eq" aria-hidden="true">=</span>
                <span>Lige</span>
              </button>
              <button type="button" className="btn btn-lg hv-pick" onClick={() => choose('them')} aria-label={`${oppName} vinder`}>
                {opp === 'mentor' ? <Icon name="users" size={44} /> : <Frog size={56} />}
                <Icon name="trophy" />
                <span>{oppName} vinder</span>
              </button>
            </div>
          ) : (
            <div className="center">
              <button type="button" className="btn btn-primary btn-lg" onClick={next} autoFocus aria-label="Næste kort">
                <Icon name="next" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
