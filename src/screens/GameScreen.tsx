import { lazy, Suspense, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { dayKey, starsFor } from '../engine/progression'
import type { MisconceptionId } from '../core/misconceptions'
import { Frog } from '../components/art'
import { Icon } from '../components/Icon'
import { Confetti } from '../components/Confetti'
import { SpeechNote } from '../components/SpeakButton'
import { useWorldTheme } from '../components/WorldTheme'
import { GAMES_BY_ID } from '../skills'
import { finishSession, logAttempt } from '../storage/actions'
import type { Profile, ProfileProgress } from '../storage/schema'
import { emptyProgress } from '../storage/schema'
import { useData } from '../storage/store'
import { sfx } from '../speech/sound'
import { Loading } from './App'
import { gameOpen } from './ChildHome'

export interface GameProps {
  profile: Profile
  progress: ProfileProgress
  /** registrér et svar (logges på spillets færdighed, eller en anden) */
  onAttempt: (ok: boolean, misconception?: MisconceptionId, skill?: string) => void
  onFinish: (summary: { correct: number; total: number; text?: string }) => void
}

const GAME_COMPONENTS: Record<string, React.LazyExoticComponent<(p: GameProps) => React.ReactElement>> = {
  'hoejest-vinder': lazy(() => import('../games/HoejestVinder')),
  'gaet-mit-tal': lazy(() => import('../games/GaetMitTal')),
  talgaden: lazy(() => import('../games/Talgaden')),
  ballonerne: lazy(() => import('../games/Ballonerne')),
  krokodillen: lazy(() => import('../games/Krokodillen')),
  'froeens-bro': lazy(() => import('../games/FroeensBro')),
  klodsfabrikken: lazy(() => import('../games/Klodsfabrikken')),
  'ram-tallet': lazy(() => import('../games/RamTallet')),
  butikken: lazy(() => import('../games/Butikken')),
  'decimal-duel': lazy(() => import('../games/DecimalDuel')),
  makkerpar: lazy(() => import('../games/Makkerpar')),
}

export function GameScreen() {
  const { profileId, gameId } = useParams()
  const data = useData((d) => d)
  const profile = data.profiles.find((p) => p.id === profileId)
  const game = gameId ? GAMES_BY_ID[gameId] : undefined
  useWorldTheme(profile?.world ?? null)
  const start = useRef(Date.now())
  const [done, setDone] = useState<null | { correct: number; total: number; stars: number; text?: string }>(null)
  const [round, setRound] = useState(0)
  if (!profile || !game || game.world !== profile.world) return <Navigate to="/" replace />
  const progress = data.progress[profile.id] ?? emptyProgress()
  if (!gameOpen(game, progress)) return <Navigate to={`/b/${profile.id}`} replace />
  const Comp = GAME_COMPONENTS[game.id]
  const leo = profile.world === 'smaa-tal'

  const onAttempt = (ok: boolean, mis?: MisconceptionId, skill?: string): void => {
    const t = Date.now()
    logAttempt(profile.id, skill ?? game.skill, { t, day: dayKey(t), ok, hinted: false, mis, act: `spil:${game.id}` })
  }
  const onFinish = (s: { correct: number; total: number; text?: string }): void => {
    const stars = starsFor(s.correct, s.total)
    finishSession({ profileId: profile.id, start: start.current, end: Date.now(), kind: 'spil', title: game.title, skills: [game.skill], correct: s.correct, total: s.total, stars, misconceptions: [] })
    sfx.finish()
    setDone({ ...s, stars })
  }

  return (
    <div className={`page game-page round-${profile.world}`}>
      <header className="topbar round-top">
        <Link to={leo ? `/b/${profile.id}/spil` : `/b/${profile.id}`} className="btn btn-icon btn-soft" aria-label={leo ? 'Tilbage til legepladsen' : 'Tilbage til basen'}>
          <Icon name="back" />
        </Link>
        <div className="round-title">
          <span className="muted">{leo ? 'Legepladsen' : 'Arena'}</span>
          <strong>{game.title}</strong>
        </div>
      </header>
      <SpeechNote />
      <main className="round-main game-main">
        {done && done.stars >= 2 && <Confetti />}
        {done ? (
          <div className="end-card card anim-pop">
            {leo ? <Frog size={110} mood="jubel" /> : <Icon name="trophy" size={60} />}
            <h1>{leo ? 'Godt spillet!' : 'Spillet er slut'}</h1>
            <div className="end-stars" aria-label={`${done.stars} af 3 stjerner`}>
              {[0, 1, 2].map((i) => (
                <span key={i} className={`end-star${i < done.stars ? ' on' : ''}`} style={{ animationDelay: `${300 + i * 250}ms` }}>
                  <Icon name="star" size={leo ? 64 : 48} />
                </span>
              ))}
            </div>
            {done.text && <p className="end-score">{done.text}</p>}
            <div className="btn-row end-actions">
              <Link to={leo ? `/b/${profile.id}/spil` : `/b/${profile.id}`} className="btn btn-primary btn-lg">
                <Icon name={leo ? 'cards' : 'home'} /> {leo ? 'Flere spil' : 'Til basen'}
              </Link>
              <button
                type="button"
                className="btn btn-soft btn-lg"
                onClick={() => {
                  start.current = Date.now()
                  setDone(null)
                  setRound((r) => r + 1)
                }}
              >
                <Icon name="retry" /> Spil igen
              </button>
            </div>
          </div>
        ) : Comp ? (
          <Suspense fallback={<Loading />}>
            <Comp key={round} profile={profile} progress={progress} onAttempt={onAttempt} onFinish={onFinish} />
          </Suspense>
        ) : null}
      </main>
    </div>
  )
}
