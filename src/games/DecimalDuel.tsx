/** Spil: "Decimal-duel" – cifferkort placeres én ad gangen på pladserne; størst (eller mindst) vinder. */
import { Fragment, useMemo, useState } from 'react'
import { formatQ } from '../core/format'
import { type Q, cmp, dec, floor, max, min, q } from '../core/q'
import { createRng, hashSeed } from '../core/rng'
import { Icon } from '../components/Icon'
import { ZoomLine } from '../components/manip/fred'
import type { GameProps } from '../screens/GameScreen'
import { OpponentPick, Score } from './common'
import { sfx } from '../speech/sound'

const SLOTS = ['enere', 'tiendedele', 'hundrededele'] as const
const ROUNDS = 4
type Board = (number | null)[]

function valueOf(b: Board): Q {
  return dec((b[0] ?? 0) * 100 + (b[1] ?? 0) * 10 + (b[2] ?? 0), 2)
}

/** enkel computerstrategi: store cifre forrest ved "størst", små ved "mindst" */
function cpuPlace(b: Board, digit: number, goal: 'stoerst' | 'mindst'): number {
  const free = b.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0)
  const high = goal === 'stoerst' ? digit >= 6 : digit <= 3
  const low = goal === 'stoerst' ? digit <= 3 : digit >= 6
  if (high) return free[0]!
  if (low) return free[free.length - 1]!
  return free[Math.floor(free.length / 2)]!
}

function Slots({ board, onPick, active, who }: { board: Board; onPick?: (i: number) => void; active: boolean; who: string }) {
  return (
    <div className="duel-board" aria-label={`${who}s tal`}>
      <span className="duel-who">{who}</span>
      <div className="duel-slots tabular">
        {SLOTS.map((s, i) => (
          <Fragment key={s}>
            {i === 1 && (
              <span className="duel-comma" aria-hidden="true">
                ,
              </span>
            )}
          <span className="duel-slot-wrap">
            <button type="button" className={`duel-slot${board[i] !== null ? ' filled' : ''}`} disabled={!active || board[i] !== null} onClick={() => onPick?.(i)} aria-label={`${s}${board[i] !== null ? `: ${board[i]}` : ' – tom plads'}`}>
              {board[i] ?? ''}
            </button>
            <small className="duel-slot-name">{s}</small>
          </span>
          </Fragment>
        ))}
      </div>
    </div>
  )
}

export default function DecimalDuel({ profile, onAttempt, onFinish }: GameProps) {
  const [opp, setOpp] = useState<'cpu' | 'mentor' | null>(null)
  const [round, setRound] = useState(0)
  const rngSeed = useMemo(() => hashSeed('duel', Date.now()), [])
  const plan = useMemo(() => {
    const rng = createRng(rngSeed + round)
    return { digits: Array.from({ length: 6 }, () => rng.int(0, 9)), goal: (round % 2 === 0 ? 'stoerst' : 'mindst') as 'stoerst' | 'mindst' }
  }, [rngSeed, round])
  const [me, setMe] = useState<Board>([null, null, null])
  const [them, setThem] = useState<Board>([null, null, null])
  const [turn, setTurn] = useState(0) // 0..5: lige = barnet, ulige = modstander
  const [judge, setJudge] = useState<null | 'me' | 'them' | 'tie'>(null)
  const [wins, setWins] = useState(0)
  const [right, setRight] = useState(0)
  const oppName = opp === 'mentor' ? 'Mentor' : 'Robotten'

  if (!opp) return <OpponentPick onPick={setOpp} leo={false} cpuName="Spil mod robotten" />

  const digit = plan.digits[turn]
  const myTurn = turn < 6 && turn % 2 === 0
  const place = (i: number, mine: boolean): void => {
    if (digit === undefined) return
    sfx.tap()
    if (mine) setMe((b) => b.map((v, j) => (j === i ? digit : v)))
    else setThem((b) => b.map((v, j) => (j === i ? digit : v)))
    const next = turn + 1
    setTurn(next)
    // computeren placerer straks
    if (mine && opp === 'cpu' && next < 6) {
      const d2 = plan.digits[next]!
      window.setTimeout(() => {
        setThem((b) => {
          const k = cpuPlace(b, d2, plan.goal)
          return b.map((v, j) => (j === k ? d2 : v))
        })
        setTurn(next + 1)
      }, 650)
    }
  }
  const done = turn >= 6
  const a = valueOf(me)
  const b = valueOf(them)
  const c = cmp(a, b)
  const truth: 'me' | 'them' | 'tie' = c === 0 ? 'tie' : (plan.goal === 'stoerst' ? c > 0 : c < 0) ? 'me' : 'them'

  const choose = (j: 'me' | 'them' | 'tie'): void => {
    const ok = j === truth
    onAttempt(ok, ok ? undefined : 'LANGT_ER_STORT', 'd4-sammenlign')
    if (ok) {
      setRight((r) => r + 1)
      sfx.correct()
    } else sfx.hmm()
    if (truth === 'me') setWins((w) => w + 1)
    setJudge(j)
  }
  // spænd på 1, 2, 5 eller 10 hele giver pæne etiketter på tallinjen
  const loN = floor(min(a, b))
  const need = floor(max(a, b)) + 1 - loN
  const span = [1, 2, 5, 10].find((x) => x >= need) ?? 10
  const lo = q(Math.max(0, Math.min(loN, 10 - span)))
  const hi = q(Math.max(0, Math.min(loN, 10 - span)) + span)

  return (
    <div className="game duel">
      <Score items={[{ label: 'Runde', value: `${round + 1}/${ROUNDS}` }, { label: `${profile.name} vandt`, value: wins }]} />
      <p className="duel-goal">
        Mål: lav det <strong>{plan.goal === 'stoerst' ? 'STØRSTE' : 'MINDSTE'}</strong> tal
      </p>
      {!done && (
        <div className="duel-card anim-pop" aria-live="polite">
          <span className="muted">{myTurn ? 'Dit kort' : `${oppName}s kort`}</span>
          <span className="duel-digit tabular">{digit}</span>
          <span className="muted small">{myTurn ? 'Tryk på en tom plads' : opp === 'mentor' ? 'Mentor: tryk på en plads' : 'Robotten tænker …'}</span>
        </div>
      )}
      <div className="duel-boards">
        <Slots board={me} active={myTurn} onPick={(i) => place(i, true)} who={profile.name} />
        <Slots board={them} active={!done && !myTurn && opp === 'mentor'} onPick={(i) => place(i, false)} who={oppName} />
      </div>
      {done && !judge && (
        <div className="duel-judge anim-up">
          <strong>Hvem vandt runden?</strong>
          <div className="btn-row">
            <button type="button" className="btn btn-soft btn-lg" onClick={() => choose('me')}>
              {profile.name} ({formatQ(a, { minDecimals: 2 })})
            </button>
            <button type="button" className="btn btn-soft btn-lg" onClick={() => choose('them')}>
              {oppName} ({formatQ(b, { minDecimals: 2 })})
            </button>
            <button type="button" className="btn btn-ghost btn-lg" onClick={() => choose('tie')}>
              Uafgjort
            </button>
          </div>
        </div>
      )}
      {judge && (
        <div className="duel-reveal anim-fade">
          <ZoomLine
            min={lo}
            max={hi}
            marks={[
              { value: a, tone: 'a', label: formatQ(a, { minDecimals: 2 }) },
              { value: b, tone: 'b', label: formatQ(b, { minDecimals: 2 }) },
            ]}
          />
          <p>
            {judge === truth ? 'Rigtigt set! ' : 'Lad os tjekke det sammen: '}
            {truth === 'tie' ? 'Tallene er lige store.' : `${formatQ(c > 0 ? a : b, { minDecimals: 2 })} ligger længst til højre – det er størst.`} Sammenlign enerne først, så tiendedelene.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            autoFocus
            onClick={() => {
              if (round + 1 >= ROUNDS) onFinish({ correct: right, total: ROUNDS, text: `Du vandt ${wins} af ${ROUNDS} runder.` })
              else {
                setRound(round + 1)
                setMe([null, null, null])
                setThem([null, null, null])
                setTurn(0)
                setJudge(null)
              }
            }}
          >
            Næste runde <Icon name="next" />
          </button>
        </div>
      )}
    </div>
  )
}
