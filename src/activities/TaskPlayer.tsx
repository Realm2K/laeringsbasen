/** Fælles aktivitetsskal: instruktion, oplæsning, visualisering ("Vis mig"), svar, hint-stige og feedback. */
import { E2E } from '../e2e'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MISCONCEPTIONS, type MisconceptionId } from '../core/misconceptions'
import { createRng } from '../core/rng'
import type { Task, WorldId } from '../generators/types'
import { Frog } from '../components/art'
import { Icon } from '../components/Icon'
import { CaptionContext, Visual } from '../components/manip/Visual'
import { speak, stopSpeaking } from '../speech/speech'
import { sfx } from '../speech/sound'
import { ResponseView, type Submission } from './responses'
import { SpeakButton } from '../components/SpeakButton'

export interface AnswerEvent {
  correct: boolean
  attempt: number
  hinted: boolean
  misconception?: MisconceptionId
  points?: number
}

const PRAISE_LEO = ['Flot!', 'Sådan!', 'Godt set!', 'Super!', 'Ja! Det er rigtigt!', 'Du fandt den!']
const PRAISE_FRED = ['Korrekt.', 'Skarpt!', 'Helt rigtigt.', 'Sådan!', 'Præcis.', 'Godt ræsonneret.']
const REFLECT_LEO = ['Hvordan kunne du se det? Fortæl det til din voksne.', 'Kan du vise med fingeren, hvordan du fandt det?']

type Phase = { kind: 'answering' } | { kind: 'correct'; close?: boolean; points?: number } | { kind: 'wrong'; attempt: number; sub: Submission } | { kind: 'why' } | { kind: 'reveal'; sub: Submission }

export function TaskPlayer({
  task,
  world,
  autoRead,
  onAnswer,
  onDone,
  showWorkedFirst,
  timerSeconds,
}: {
  task: Task
  world: WorldId
  autoRead: boolean
  onAnswer: (e: AnswerEvent) => void
  onDone: () => void
  showWorkedFirst?: boolean
  timerSeconds?: number
}) {
  const leo = world === 'smaa-tal'
  const [phase, setPhase] = useState<Phase>({ kind: 'answering' })
  const [hintLevel, setHintLevel] = useState(0)
  const [showVisual, setShowVisual] = useState(task.support !== 'abstract')
  const [excluded, setExcluded] = useState<string[]>([])
  const [attempt, setAttempt] = useState(1)
  const [worked, setWorked] = useState(!!showWorkedFirst)
  const [responseKey, setResponseKey] = useState(0)
  const rng = useMemo(() => createRng(task.seed ^ 0x5bd1e995), [task.seed])
  const praise = useMemo(() => rng.pick(leo ? PRAISE_LEO : PRAISE_FRED), [rng, leo])
  const askWhy = useMemo(() => !!task.why && rng.chance(0.4), [rng, task.why])
  const reflect = useMemo(() => (leo && rng.chance(0.25) ? rng.pick(REFLECT_LEO) : null), [rng, leo])
  const startT = useRef(Date.now())
  const [timeLeft, setTimeLeft] = useState(timerSeconds ?? 0)
  const [lightning, setLightning] = useState(false)

  const say = task.speak ?? task.prompt

  useEffect(() => {
    if (worked) {
      if (leo && autoRead) speak(`Lad os først se et eksempel. ${task.hints.worked.intro} ${task.hints.worked.steps.join(' ')}`)
      return
    }
    if (leo && autoRead) {
      const id = window.setTimeout(() => speak(say), 250)
      return () => window.clearTimeout(id)
    }
    return undefined
  }, [worked]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => stopSpeaking(), [])

  // feedback og hjælp skal altid være synlig – rul den ind i billedet
  useEffect(() => {
    if (phase.kind === 'answering' && hintLevel === 0) return
    const id = requestAnimationFrame(() => {
      const el = document.querySelector(phase.kind === 'answering' ? '.hint-card' : '.feedback')
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      el?.scrollIntoView?.({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
    })
    return () => cancelAnimationFrame(id)
  }, [phase.kind, hintLevel])

  // valgfri tidsudfordring (kun Frederik)
  useEffect(() => {
    if (!timerSeconds || worked || phase.kind !== 'answering') return
    const id = window.setInterval(() => {
      const left = Math.max(0, timerSeconds - Math.floor((Date.now() - startT.current) / 1000))
      setTimeLeft(left)
    }, 250)
    return () => window.clearInterval(id)
  }, [timerSeconds, worked, phase.kind])

  const submit = (s: Submission, choiceId?: string): void => {
    const hinted = hintLevel > 0
    onAnswer({ correct: s.correct, attempt, hinted, misconception: s.misconception, points: s.points })
    if (s.correct) {
      sfx.correct()
      if (timerSeconds && timeLeft > 0 && attempt === 1) setLightning(true)
      setPhase({ kind: 'correct', close: s.close, points: s.points })
      const msg = s.close ? (leo ? 'Tæt på! Godt!' : 'Tæt på!') : praise
      if (leo) speak(reflect ? `${msg} ${reflect}` : msg)
    } else {
      sfx.hmm()
      if (choiceId) setExcluded((x) => [...x, choiceId])
      if (attempt >= 2) {
        setPhase({ kind: 'reveal', sub: s })
        if (leo) speak(`Se her. ${task.explanation}`)
      } else {
        setPhase({ kind: 'wrong', attempt, sub: s })
        const specific = s.feedback ?? (s.misconception ? MISCONCEPTIONS[s.misconception].feedback : '')
        if (leo) speak(`Lad os tjekke det sammen. ${specific} ${task.explanation}`)
      }
      setAttempt((a) => a + 1)
    }
  }

  const retry = (): void => {
    stopSpeaking()
    setPhase({ kind: 'answering' })
    setResponseKey((k) => k + 1)
    if (leo && autoRead) speak(say)
  }

  const nextHint = (): void => {
    const lvl = Math.min(3, hintLevel + 1)
    setHintLevel(lvl)
    if (lvl === 1) speak(task.hints.nudge)
    if (lvl === 2) {
      speak(task.hints.visual.text)
      setShowVisual(true)
    }
    if (lvl === 3) speak(`${task.hints.worked.intro}. ${task.hints.worked.steps.join(' ')}`)
  }

  if (worked) {
    return (
      <section className="task worked-first anim-up" aria-labelledby="worked-title">
        <div className="task-head">
          {leo && <Frog size={72} mood="taenker" />}
          <div className="bubble">
            <h2 id="worked-title" className="prompt">Lad os først se et eksempel</h2>
            <SpeakButton text={`${task.hints.worked.intro}. ${task.hints.worked.steps.join(' ')}`} />
          </div>
        </div>
        <WorkedView w={task.hints.worked} />
        <div className="response-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={() => setWorked(false)} autoFocus>
            Nu prøver jeg <Icon name="next" />
          </button>
        </div>
      </section>
    )
  }

  const answering = phase.kind === 'answering'
  return (
    <section className={`task task-${task.response.kind}`} aria-labelledby="task-prompt">
      <div className="task-head">
        {leo && <Frog size={72} mood={phase.kind === 'correct' ? 'jubel' : phase.kind === 'wrong' || phase.kind === 'reveal' ? 'taenker' : 'glad'} className="task-frog" />}
        <div className="bubble">
          <h2 id="task-prompt" className="prompt">
            {task.prompt}
          </h2>
          <div className="bubble-tools">
            {answering && task.visual && task.support === 'abstract' && (
              <button type="button" className={`btn btn-soft tool-btn${showVisual ? ' on' : ''}`} onClick={() => setShowVisual((v) => !v)} aria-pressed={showVisual}>
                <Icon name="eye" /> <span>{showVisual ? 'Skjul' : 'Vis mig'}</span>
              </button>
            )}
            {answering && (
              <button type="button" className="btn btn-soft tool-btn hint-btn" onClick={nextHint} disabled={hintLevel >= 3} aria-label={`Hjælp, trin ${Math.min(3, hintLevel + 1)} af 3`}>
                <Icon name="bulb" /> <span>Hjælp</span>
                <span className="hint-dots" aria-hidden="true">
                  {[1, 2, 3].map((i) => (
                    <i key={i} className={i <= hintLevel ? 'on' : ''} />
                  ))}
                </span>
              </button>
            )}
            <SpeakButton text={say} big={leo} />
          </div>
        </div>
        {timerSeconds ? (
          <div className={`timer${timeLeft === 0 ? ' out' : ''}`} aria-label={`Tid tilbage: ${timeLeft} sekunder`}>
            <Icon name="timer" size={18} />
            <span className="tabular">{timeLeft}s</span>
            <span className="timer-bar">
              <span style={{ width: `${(timeLeft / timerSeconds) * 100}%` }} />
            </span>
          </div>
        ) : null}
      </div>

      {task.stimulus && (
        <div className="task-stimulus">
          <Visual spec={task.stimulus} />
        </div>
      )}

      {task.visual && (showVisual ? (
        <div className={`task-visual support-${task.support} anim-fade`}>
          <Visual spec={task.visual} interactive={!leo} />
        </div>
      ) : null)}

      {hintLevel > 0 && answering && <HintCard level={hintLevel} task={task} />}

      <div className="task-response">
        <ResponseView key={responseKey} response={task.response} world={world} disabled={!answering} excluded={excluded} onSubmit={submit} />
      </div>
      {E2E && answering && (
        <div className="sr-only">
          <button type="button" data-testid="e2e-solve" onClick={() => submit({ correct: true })}>
            e2e rigtigt
          </button>
          <button type="button" data-testid="e2e-wrong" onClick={() => submit({ correct: false })}>
            e2e forkert
          </button>
        </div>
      )}

      {phase.kind === 'correct' && (
        <div className="feedback good anim-up" role="status">
          <div className="fb-icon" aria-hidden="true">
            <Icon name="check" size={36} strokeWidth={3} />
          </div>
          <div className="fb-body">
            <strong className="fb-title">{phase.close ? 'Tæt på!' : praise}</strong>
            {!leo && phase.points !== undefined && <span className="fb-points">+{phase.points} point</span>}
            {lightning && (
              <span className="fb-lightning">
                <Icon name="zap" size={18} /> Lyn-bonus!
              </span>
            )}
            {reflect && <p className="fb-text">{reflect}</p>}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-lg fb-next"
            onClick={() => {
              stopSpeaking()
              if (askWhy && !leo) setPhase({ kind: 'why' })
              else onDone()
            }}
            autoFocus
            aria-label="Videre"
          >
            {leo ? '' : 'Videre'} <Icon name="next" />
          </button>
        </div>
      )}

      {phase.kind === 'why' && task.why && <WhyCard why={task.why} onDone={onDone} />}

      {(phase.kind === 'wrong' || phase.kind === 'reveal') && (
        <CheckCard
          task={task}
          leo={leo}
          reveal={phase.kind === 'reveal'}
          specific={phase.kind === 'wrong' ? (phase.sub.feedback ?? (phase.sub.misconception ? MISCONCEPTIONS[phase.sub.misconception].feedback : undefined)) : undefined}
          onRetry={retry}
          onNext={() => {
            stopSpeaking()
            onDone()
          }}
        />
      )}
    </section>
  )
}

/** "Lad os tjekke det"-kortet: specifik feedback, visuelt bevis og forklaring. Bruges også af galleriet. */
export function CheckCard({ task, leo, reveal, specific, onRetry, onNext }: { task: Task; leo: boolean; reveal: boolean; specific?: string; onRetry: () => void; onNext: () => void }) {
  return (
    <div className="feedback check anim-up" role="status">
      <div className="fb-head">
        <Icon name={reveal ? 'bulb' : 'eye'} size={28} />
        <strong className="fb-title">{reveal ? 'Se her – sådan hænger det sammen' : leo ? 'Lad os tjekke det sammen' : 'Lad os tjekke det'}</strong>
      </div>
      {specific && <p className="fb-specific">{specific}</p>}
      <div className="fb-proof">
        <CaptionContext.Provider value={true}>
          <Visual spec={task.proof} interactive={!leo} />
        </CaptionContext.Provider>
      </div>
      <p className="fb-text">{task.explanation}</p>
      <div className="btn-row fb-actions">
        {reveal ? (
          <button type="button" className="btn btn-primary btn-lg" onClick={onNext} autoFocus>
            Videre <Icon name="next" />
          </button>
        ) : (
          <button type="button" className="btn btn-primary btn-lg" onClick={onRetry} autoFocus>
            <Icon name="retry" /> Prøv igen
          </button>
        )}
        {leo && <SpeakButton text={task.explanation} />}
      </div>
    </div>
  )
}

export function HintCard({ level, task }: { level: number; task: Task }) {
  return (
    <div className="hint-card anim-up" role="note" aria-label={`Hjælp trin ${level}`}>
      <div className="hint-step">
        <Icon name="bulb" size={20} /> <strong>{task.hints.nudge}</strong>
      </div>
      {level >= 2 && (
        <div className="hint-step">
          <span>{task.hints.visual.text}</span>
          <div className="hint-visual">
            <Visual spec={task.hints.visual.visual} />
          </div>
        </div>
      )}
      {level >= 3 && <WorkedView w={task.hints.worked} />}
    </div>
  )
}

export function WorkedView({ w }: { w: Task['hints']['worked'] }) {
  return (
    <div className="worked">
      <div className="worked-title">{w.intro}</div>
      <ol className="worked-steps">
        {w.steps.map((s, i) => (
          <li key={i} style={{ animationDelay: `${i * 250}ms` }} className="anim-up">
            {s}
          </li>
        ))}
      </ol>
      {w.visual && (
        <div className="worked-visual">
          <CaptionContext.Provider value={true}>
            <Visual spec={w.visual} />
          </CaptionContext.Provider>
        </div>
      )}
    </div>
  )
}

function WhyCard({ why, onDone }: { why: NonNullable<Task['why']>; onDone: () => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const ok = picked !== null && why.choices[picked]?.correct
  return (
    <div className="feedback why anim-up" role="group" aria-labelledby="why-q">
      <div className="fb-head">
        <Icon name="question" size={26} />
        <strong id="why-q" className="fb-title">
          Hvorfor? {why.question}
        </strong>
      </div>
      <div className="why-choices">
        {why.choices.map((c, i) => (
          <button
            type="button"
            key={i}
            className={`btn why-choice${picked === i ? (c.correct ? ' right' : ' wrong') : ''}`}
            onClick={() => setPicked(i)}
            disabled={ok === true}
          >
            {picked === i && <Icon name={c.correct ? 'check' : 'x'} size={18} />} {c.label}
          </button>
        ))}
      </div>
      {picked !== null && !ok && <p className="fb-text">Ikke helt – prøv en anden forklaring.</p>}
      <div className="btn-row fb-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={onDone}>
          {ok ? 'Videre' : 'Spring over'} <Icon name="next" />
        </button>
      </div>
    </div>
  )
}
