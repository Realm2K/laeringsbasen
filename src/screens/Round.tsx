import { E2E_FORCE } from '../e2e'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { TaskPlayer, type AnswerEvent } from '../activities/TaskPlayer'
import { hashSeed } from '../core/rng'
import { composeRound, dayKey, mastery, starsFor } from '../engine/progression'
import { ACTIVITIES } from '../generators/registry'
import type { Task } from '../generators/types'
import { Frog } from '../components/art'
import { Icon } from '../components/Icon'
import { Confetti } from '../components/Confetti'
import { SpeakButton, SpeechNote } from '../components/SpeakButton'
import { useWorldTheme } from '../components/WorldTheme'
import { SKILLS, SKILLS_BY_ID, skillsFor } from '../skills'
import { clearNeedWorked, finishSession, logAttempt, logMisconception } from '../storage/actions'
import { emptyProgress } from '../storage/schema'
import { getData, useData } from '../storage/store'
import { speak } from '../speech/speech'
import { sfx } from '../speech/sound'
import { badgeName } from './ChildHome'

export const ROUND_LEN = { 'smaa-tal': 8, 'brok-decimal': 10 } as const

export function RoundScreen() {
  const { profileId, skillId } = useParams()
  const data = useData((d) => d)
  const profile = data.profiles.find((p) => p.id === profileId)
  const skill = skillId ? SKILLS_BY_ID[skillId] : undefined
  useWorldTheme(profile?.world ?? null)
  const [again, setAgain] = useState(0)
  if (!profile || !skill) return <Navigate to="/" replace />
  return <Round key={`${profile.id}-${skill.id}-${again}`} profileId={profile.id} skillId={skill.id} onAgain={() => setAgain((a) => a + 1)} />
}

interface Result {
  skill: string
  correct: boolean
  misconception?: string
}

function Round({ profileId, skillId, onAgain }: { profileId: string; skillId: string; onAgain: () => void }) {
  const data = useData((d) => d)
  const profile = data.profiles.find((p) => p.id === profileId)!
  const world = profile.world
  const leo = world === 'smaa-tal'
  const skill = SKILLS_BY_ID[skillId]!
  const startProgress = useRef(getData().progress[profileId] ?? emptyProgress())
  const sessionSeed = useRef(hashSeed(profileId, skillId, Date.now()))
  const start = useRef(Date.now())
  const plan = useMemo(
    () =>
      composeRound({
        skills: skillsFor(world),
        target: skill,
        state: { skills: startProgress.current.skills, unlocked: startProgress.current.unlocked, skipped: startProgress.current.skipped },
        seed: sessionSeed.current,
        length: ROUND_LEN[world],
      }),
    [world, skill],
  )
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Result[]>([])
  const [finished, setFinished] = useState<null | { stars: number; badges: string[] }>(null)
  const tasks = useRef<Map<number, { task: Task; worked: boolean }>>(new Map())
  const timer = world === 'brok-decimal' && (data.progress[profileId]?.timerChallenge ?? false)

  const current = (() => {
    if (finished || index >= plan.length) return null
    const cached = tasks.current.get(index)
    if (cached) return cached
    const forced = E2E_FORCE.act && ACTIVITIES[E2E_FORCE.act] ? E2E_FORCE.act : null
    const item = forced ? { ...plan[index]!, skill: skillId, activity: forced } : plan[index]!
    const prog = getData().progress[profileId] ?? emptyProgress()
    const st = prog.skills[item.skill]
    const level = (forced && E2E_FORCE.level) || (st?.level ?? 1)
    const gen = ACTIVITIES[item.activity]!.generator
    let task: Task
    try {
      task = gen({ seed: hashSeed(sessionSeed.current, index), level, skill: item.skill })
    } catch {
      task = ACTIVITIES[SKILLS_BY_ID[item.skill]!.activities[0]!.id]!.generator({ seed: hashSeed(sessionSeed.current, index, 'fb'), level: 1, skill: item.skill })
    }
    const worked = !!st?.needWorked
    const entry = { task, worked }
    tasks.current.set(index, entry)
    return entry
  })()

  useEffect(() => {
    const item = plan[index]
    if (item && tasks.current.get(index)?.worked) clearNeedWorked(profileId, item.skill)
  }, [index, plan, profileId])

  const onAnswer = (e: AnswerEvent): void => {
    const item = plan[index]!
    if (e.attempt === 1) {
      const t = Date.now()
      logAttempt(profileId, item.skill, { t, day: dayKey(t), ok: e.correct, hinted: e.hinted, mis: e.misconception, act: item.activity })
      setResults((r) => [...r, { skill: item.skill, correct: e.correct && !e.hinted, misconception: e.misconception }])
    } else if (!e.correct && e.misconception) {
      logMisconception(profileId, e.misconception)
    }
  }

  const finish = (): void => {
    const correct = results.filter((r) => r.correct).length
    const stars = starsFor(correct, plan.length)
    const before = startProgress.current
    const after = getData().progress[profileId] ?? emptyProgress()
    const badges: string[] = []
    for (const s of SKILLS) {
      if (s.world !== world) continue
      if (!mastery(before.skills[s.id]).mastered && mastery(after.skills[s.id]).mastered) badges.push(`mestret:${s.id}`)
    }
    if (!leo) {
      if (after.rounds === 0) badges.push('foerste-mission')
      if (correct === plan.length) badges.push('perfekt-runde')
      if (after.rounds + 1 >= 10) badges.push('ti-runder')
    }
    finishSession(
      {
        profileId,
        start: start.current,
        end: Date.now(),
        kind: 'runde',
        title: skill.title,
        skills: Array.from(new Set(plan.map((p) => p.skill))),
        correct,
        total: plan.length,
        stars,
        misconceptions: results.filter((r) => r.misconception).map((r) => r.misconception as string),
      },
      badges.filter((b) => !after.badges.includes(b)),
    )
    sfx.finish()
    setFinished({ stars, badges: badges.filter((b) => !after.badges.includes(b)) })
  }

  const onDone = (): void => {
    if (index + 1 >= plan.length) finish()
    else setIndex((i) => i + 1)
  }

  if (finished) {
    return <RoundEnd world={world} profileId={profileId} stars={finished.stars} results={results} total={plan.length} badges={finished.badges} skillIds={Array.from(new Set(plan.map((p) => p.skill)))} onAgain={onAgain} />
  }

  return (
    <div className={`page round round-${world}`}>
      <header className="topbar round-top">
        <Link to={`/b/${profileId}`} className="btn btn-icon btn-soft" aria-label={leo ? 'Tilbage til kortet' : 'Tilbage til basen'}>
          <Icon name={leo ? 'map' : 'back'} />
        </Link>
        <div className="round-title">
          {!leo && <span className="muted">Mission</span>}
          <strong>{skill.title}</strong>
        </div>
        <span className="spacer" />
        <ol className="round-dots" aria-label={`Opgave ${index + 1} af ${plan.length}`}>
          {plan.map((p, i) => (
            <li key={i} className={i < index ? (results[i]?.correct ? 'ok' : 'done') : i === index ? 'now' : ''} title={p.review ? 'Repetition' : undefined}>
              {i < index && results[i]?.correct ? <Icon name="star" size={leo ? 18 : 12} /> : null}
            </li>
          ))}
        </ol>
        {!leo && (
          <span className="round-count tabular">
            {index + 1}/{plan.length}
          </span>
        )}
      </header>
      <SpeechNote />
      <main className="round-main">
        {current && (
          <TaskPlayer
            key={index}
            task={current.task}
            world={world}
            autoRead={data.settings.autoRead}
            onAnswer={onAnswer}
            onDone={onDone}
            showWorkedFirst={current.worked}
            timerSeconds={timer ? 30 : undefined}
          />
        )}
      </main>
    </div>
  )
}

function RoundEnd({
  world,
  profileId,
  stars,
  results,
  total,
  badges,
  skillIds,
  onAgain,
}: {
  world: 'smaa-tal' | 'brok-decimal'
  profileId: string
  stars: number
  results: Result[]
  total: number
  badges: string[]
  skillIds: string[]
  onAgain: () => void
}) {
  const leo = world === 'smaa-tal'
  const correct = results.filter((r) => r.correct).length
  const learned = skillIds.map((id) => SKILLS_BY_ID[id]).filter(Boolean)
  const text = `Det lærte du i dag: ${learned.map((s) => s!.learned).join(' ')}`
  useEffect(() => {
    if (!leo) return
    const id = window.setTimeout(() => speak(`Godt arbejde! Du fik ${stars} ${stars === 1 ? 'stjerne' : 'stjerner'}. ${text}`), 400)
    return () => window.clearTimeout(id)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`page round-end round-${world}`}>
      {stars >= 2 && <Confetti />}
      <main className="container end-main">
        <div className="end-card card anim-pop">
          {leo ? <Frog size={120} mood="jubel" /> : <Icon name="trophy" size={64} />}
          <h1>{leo ? 'Godt arbejde!' : 'Mission fuldført'}</h1>
          <div className="end-stars" aria-label={`${stars} af 3 stjerner`}>
            {[0, 1, 2].map((i) => (
              <span key={i} className={`end-star${i < stars ? ' on' : ''}`} style={{ animationDelay: `${300 + i * 250}ms` }}>
                <Icon name="star" size={leo ? 72 : 52} />
              </span>
            ))}
          </div>
          {!leo && (
            <p className="end-score tabular">
              {correct} af {total} rigtige i første forsøg · +{stars} XP
            </p>
          )}
          <div className="learned">
            <h2>
              Det lærte du i dag <SpeakButton text={text} />
            </h2>
            <ul>
              {learned.map((s) => (
                <li key={s!.id}>{s!.learned}</li>
              ))}
            </ul>
          </div>
          {badges.length > 0 && (
            <div className="new-badges">
              {badges.map((b) => (
                <span key={b} className="badge anim-pop">
                  <Icon name="trophy" size={18} /> Ny badge: {badgeName(b)}
                </span>
              ))}
            </div>
          )}
          <div className="btn-row end-actions">
            <Link to={`/b/${profileId}`} className="btn btn-primary btn-lg">
              <Icon name={leo ? 'map' : 'home'} /> {leo ? 'Til kortet' : 'Til basen'}
            </Link>
            <button type="button" className="btn btn-soft btn-lg" onClick={onAgain}>
              <Icon name="retry" /> {leo ? 'En gang til' : 'Ny runde'}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
