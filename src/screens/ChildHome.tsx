import { useEffect } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { type Mastery, isUnlocked, mastery } from '../engine/progression'
import { Avatar, Frog, SkillIcon } from '../components/art'
import { Icon } from '../components/Icon'
import { SpeakButton, SpeechNote } from '../components/SpeakButton'
import { useWorldTheme } from '../components/WorldTheme'
import { GAMES, SKILLS, skillsFor } from '../skills'
import type { GameDef, Skill } from '../skills/types'
import { setTimerChallenge } from '../storage/actions'
import type { Profile, ProfileProgress } from '../storage/schema'
import { emptyProgress } from '../storage/schema'
import { useData } from '../storage/store'
import { speak } from '../speech/speech'
import { useMediaQuery } from '../components/hooks'

export function ChildHome() {
  const { profileId } = useParams()
  const data = useData((d) => d)
  const profile = data.profiles.find((p) => p.id === profileId)
  useWorldTheme(profile?.world ?? null)
  if (!profile) return <Navigate to="/" replace />
  const progress = data.progress[profile.id] ?? emptyProgress()
  return profile.world === 'smaa-tal' ? <LeonoraMap profile={profile} progress={progress} autoRead={data.settings.autoRead} /> : <FrederikBase profile={profile} progress={progress} />
}

function ctxOf(p: ProfileProgress) {
  return { skills: p.skills, unlocked: p.unlocked, skipped: p.skipped }
}

export function starsOf(m: Mastery): number {
  return m.mastered ? 3 : m.pct >= 60 ? 2 : m.pct >= 30 ? 1 : 0
}

// ───────────────────── Leonora: eventyrkortet ─────────────────────

const STOPS: [number, number][] = [
  [120, 540],
  [310, 470],
  [215, 315],
  [420, 225],
  [625, 300],
  [770, 165],
  [905, 300],
]
const GAME_POS: [number, number][] = [
  [520, 520],
  [720, 480],
  [905, 520],
]

/** Stående skærm (fx iPad på højkant): et højt kort, hvor stien snor sig opad. */
const PW = 640
const PH = 1060
const STOPS_P: [number, number][] = [
  [130, 960],
  [330, 860],
  [510, 750],
  [330, 630],
  [130, 510],
  [330, 390],
  [500, 270],
]
const GAME_POS_P: [number, number][] = [
  [115, 275],
  [515, 505],
  [120, 755],
]

function MapBackground({ portrait, pathD }: { portrait: boolean; pathD: string }) {
  const W = portrait ? PW : 1000
  const H = portrait ? PH : 640
  const trees: [number, number][] = portrait
    ? [[40, 640], [600, 880], [250, 190], [600, 370], [40, 420], [600, 660]]
    : [[70, 380], [860, 420], [380, 380], [980, 250], [60, 250]]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="map-bg" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9f1ff" />
          <stop offset="1" stopColor="#fff6e8" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#sky)" rx="36" />
      {portrait ? (
        <>
          <path d="M0 330Q160 280 330 320T640 300V1060H0z" fill="#dff3df" />
          <path d="M0 600Q200 550 360 600T640 580V1060H0z" fill="#cdeccf" />
          <path d="M0 840Q220 790 420 840T640 820V1060H0z" fill="#b5e2b8" />
          <ellipse cx="490" cy="985" rx="90" ry="30" fill="#9fd6f5" stroke="#6bb7e0" strokeWidth="4" />
        </>
      ) : (
        <>
          <path d="M0 420Q160 340 330 400T680 380T1000 360V640H0z" fill="#cdeccf" />
          <path d="M0 520Q200 470 420 520T1000 500V640H0z" fill="#b5e2b8" />
          <ellipse cx="560" cy="420" rx="90" ry="34" fill="#9fd6f5" stroke="#6bb7e0" strokeWidth="4" />
        </>
      )}
      {trees.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <rect x="-6" y="0" width="12" height="40" fill="#8d5a32" />
          <circle cy="-10" r="34" fill="#6cc070" stroke="#3f8f44" strokeWidth="4" />
        </g>
      ))}
      <circle cx={portrait ? 560 : 900} cy={portrait ? 90 : 80} r="44" fill="#ffd54f" />
      <path d={pathD} fill="none" stroke="#e8c79a" strokeWidth="44" strokeLinecap="round" />
      <path d={pathD} fill="none" stroke="#fff3df" strokeWidth="30" strokeLinecap="round" strokeDasharray="2 26" />
    </svg>
  )
}

function LeonoraMap({ profile, progress, autoRead }: { profile: Profile; progress: ProfileProgress; autoRead: boolean }) {
  const nav = useNavigate()
  const skills = skillsFor('smaa-tal')
  const games = GAMES.filter((g) => g.world === 'smaa-tal')
  const ctx = ctxOf(progress)
  const states = skills.map((s) => ({ s, m: mastery(progress.skills[s.id]), open: isUnlocked(s, ctx) }))
  const focus = progress.focusSkill && skills.find((s) => s.id === progress.focusSkill) ? progress.focusSkill : null
  const current = focus ?? states.find((x) => x.open && !x.m.mastered)?.s.id ?? states[states.length - 1]?.s.id
  const curIdx = Math.max(0, skills.findIndex((s) => s.id === current))
  const intro = 'Vælg en bane på kortet. Frøen Hop venter på dig.'
  useEffect(() => {
    if (!autoRead) return
    const id = window.setTimeout(() => speak(`Hej ${profile.name}! ${intro}`), 400)
    return () => window.clearTimeout(id)
  }, [profile.name, autoRead])
  const portrait = useMediaQuery('(max-aspect-ratio: 4/5)')
  const stops = portrait ? STOPS_P : STOPS
  const gamePos = portrait ? GAME_POS_P : GAME_POS
  const W = portrait ? PW : 1000
  const H = portrait ? PH : 640
  const pathD = stops.map(([x, y], i) => (i === 0 ? `M${x} ${y}` : `Q${(stops[i - 1]![0] + x) / 2 + (i % 2 ? 60 : -60)} ${(stops[i - 1]![1] + y) / 2} ${x} ${y}`)).join(' ')
  const pos = stops[curIdx] ?? stops[0]!
  const at = ([x, y]: [number, number]) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` })
  return (
    <div className="page leo-home">
      <header className="topbar leo-top">
        <Link to="/" className="btn btn-icon btn-soft" aria-label="Skift barn">
          <Icon name="home" />
        </Link>
        <Avatar id={profile.avatar} size={52} />
        <strong className="leo-name">{profile.name}</strong>
        <span className="spacer" />
        <span className="star-count" aria-label={`${progress.stars} stjerner`}>
          <Icon name="star" size={28} style={{ color: '#f5b400' }} /> <span className="tabular">{progress.stars}</span>
        </span>
        <SpeakButton text={intro} big />
      </header>
      <SpeechNote />
      <main className="map-wrap">
        <div className={`map${portrait ? ' portrait' : ''}`}>
          <MapBackground portrait={portrait} pathD={pathD} />
          {states.map(({ s, m, open }, i) => {
            const xy = stops[i] ?? [0, 0]
            const stars = starsOf(m)
            return (
              <button
                type="button"
                key={s.id}
                className={`map-stop${open ? '' : ' locked'}${s.id === current ? ' current' : ''}${m.mastered ? ' done' : ''}`}
                style={at(xy)}
                onClick={() => {
                  if (!open) {
                    speak('Den bane er låst endnu. Øv dig på banen før.')
                    return
                  }
                  speak(s.title)
                  nav(`/b/${profile.id}/runde/${s.id}`)
                }}
                aria-label={`Bane ${i + 1}: ${s.title}. ${open ? `${stars} af 3 stjerner` : 'Låst'}${s.id === focus ? '. Dagens fokus' : ''}`}
              >
                <span className="stop-num" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="stop-icon">{open ? <SkillIcon name={s.icon} size={52} /> : <Icon name="lock" size={36} />}</span>
                <span className="stop-stars" aria-hidden="true">
                  {[0, 1, 2].map((k) => (
                    <Icon key={k} name="star" size={20} style={{ color: k < stars ? '#f5b400' : 'rgba(0,0,0,.15)' }} />
                  ))}
                </span>
                {s.id === focus && (
                  <span className="stop-focus" aria-hidden="true">
                    <Icon name="flag" size={18} />
                  </span>
                )}
              </button>
            )
          })}
          {games.map((g, i) => {
            const xy = gamePos[i] ?? [0, 0]
            const open = gameOpen(g, progress)
            return (
              <button
                type="button"
                key={g.id}
                className={`map-game${open ? '' : ' locked'}`}
                style={at(xy)}
                onClick={() => {
                  if (!open) {
                    speak('Spillet er låst endnu.')
                    return
                  }
                  speak(g.title)
                  nav(`/b/${profile.id}/spil/${g.id}`)
                }}
                aria-label={`Spil: ${g.title}${open ? '' : ' (låst)'}`}
              >
                <span className="game-roof" aria-hidden="true" />
                <span className="game-icon">{open ? <SkillIcon name={g.icon} size={44} /> : <Icon name="lock" size={30} />}</span>
                <span className="game-name">{g.title}</span>
              </button>
            )
          })}
          <div className="map-frog" style={at([pos[0] - 70, pos[1] - 102])} aria-hidden="true">
            <Frog size={84} mood="glad" />
          </div>
        </div>
      </main>
    </div>
  )
}

export function gameOpen(g: GameDef, progress: ProfileProgress): boolean {
  if (progress.unlocked.includes(`spil:${g.id}`)) return true
  const ctx = ctxOf(progress)
  return g.requires.every((r) => {
    const s = SKILLS.find((x) => x.id === r)
    return !s || ctx.skipped.includes(r) || (isUnlocked(s, ctx) && mastery(progress.skills[r]).onTrack) || ctx.unlocked.includes(r)
  })
}

// ───────────────────── Frederik: basen ─────────────────────

const MODULES: { id: 'decimal' | 'broek' | 'bro'; title: string; sub: string }[] = [
  { id: 'decimal', title: 'Decimal-labbet', sub: 'Hovedmissionen: tiendedele, hundrededele, pladsværdi og tallinjen' },
  { id: 'broek', title: 'Brøk-værkstedet', sub: 'Støtter dit hæfte med brøkvæg, figurer og tallinje' },
  { id: 'bro', title: 'Broen', sub: 'Brøker og decimaltal er to sprog for de samme tal' },
]

const RANKS = [
  { min: 0, name: 'Kadet' },
  { min: 15, name: 'Pilot' },
  { min: 45, name: 'Navigatør' },
  { min: 90, name: 'Kaptajn' },
  { min: 160, name: 'Kommandør' },
]

function FrederikBase({ profile, progress }: { profile: Profile; progress: ProfileProgress }) {
  const nav = useNavigate()
  const ctx = ctxOf(progress)
  const skills = skillsFor('brok-decimal')
  const games = GAMES.filter((g) => g.world === 'brok-decimal')
  const rank = [...RANKS].reverse().find((r) => progress.stars >= r.min) ?? RANKS[0]!
  const next = RANKS.find((r) => r.min > progress.stars)
  const mastered = skills.filter((s) => mastery(progress.skills[s.id]).mastered)
  const focus = progress.focusSkill
  return (
    <div className="page fred-home">
      <header className="topbar fred-top">
        <Link to="/" className="btn btn-icon btn-soft" aria-label="Skift profil">
          <Icon name="home" />
        </Link>
        <Avatar id={profile.avatar} size={48} />
        <div className="fred-id">
          <strong>{profile.name}</strong>
          <span className="muted">
            Rang: {rank.name}
            {next ? ` · ${next.min - progress.stars} XP til ${next.name}` : ''}
          </span>
        </div>
        <span className="spacer" />
        <span className="xp" aria-label={`${progress.stars} XP`}>
          <Icon name="zap" size={20} /> <span className="tabular">{progress.stars}</span> XP
        </span>
        <label className="switch" title="Valgfri tidsudfordring">
          <input type="checkbox" checked={progress.timerChallenge} onChange={(e) => setTimerChallenge(profile.id, e.target.checked)} />
          <span className="switch-track" aria-hidden="true" />
          <span>
            <Icon name="timer" size={18} /> Tidsudfordring
          </span>
        </label>
      </header>
      <main className="container fred-main">
        <h1 className="fred-title">
          Brøk- og decimalbasen <span className="muted">· {mastered.length}/{skills.length} missioner mestret</span>
        </h1>
        {focus && skills.find((s) => s.id === focus) && (
          <button type="button" className="focus-card" onClick={() => nav(`/b/${profile.id}/runde/${focus}`)}>
            <Icon name="flag" /> <span>Dagens fokus: <strong>{skills.find((s) => s.id === focus)!.title}</strong></span>
            <span className="spacer" />
            <span className="btn btn-primary">
              Start <Icon name="play" size={18} />
            </span>
          </button>
        )}
        {MODULES.map((mod) => (
          <section key={mod.id} className={`module module-${mod.id}`} aria-labelledby={`mod-${mod.id}`}>
            <div className="module-head">
              <h2 id={`mod-${mod.id}`}>{mod.title}</h2>
              <span className="muted">{mod.sub}</span>
            </div>
            <div className="missions">
              {skills
                .filter((s) => s.module === mod.id)
                .map((s, i) => (
                  <MissionCard key={s.id} s={s} index={i} progress={progress} open={isUnlocked(s, ctx)} onOpen={() => nav(`/b/${profile.id}/runde/${s.id}`)} focus={s.id === focus} />
                ))}
            </div>
          </section>
        ))}
        <section className="module module-arena" aria-labelledby="mod-arena">
          <div className="module-head">
            <h2 id="mod-arena">Arenaen</h2>
            <span className="muted">Spil og dueller – mod computeren eller din mentor</span>
          </div>
          <div className="missions">
            {games.map((g) => {
              const open = gameOpen(g, progress)
              return (
                <button type="button" key={g.id} className={`mission game${open ? '' : ' locked'}`} disabled={!open} onClick={() => nav(`/b/${profile.id}/spil/${g.id}`)}>
                  <span className="mission-icon">{open ? <SkillIcon name={g.icon} size={44} /> : <Icon name="lock" size={30} />}</span>
                  <span className="mission-body">
                    <strong>{g.title}</strong>
                    <span className="muted">{open ? g.description : `Låses op efter: ${g.requires.map((r) => SKILLS.find((s) => s.id === r)?.title).join(', ')}`}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>
        {progress.badges.length > 0 && (
          <section className="badges" aria-labelledby="badges-h">
            <h2 id="badges-h">Badges</h2>
            <ul className="badge-list" role="list">
              {progress.badges.map((b) => (
                <li key={b} className="badge">
                  <Icon name="trophy" size={20} /> {badgeName(b)}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  )
}

export function badgeName(id: string): string {
  if (id.startsWith('mestret:')) return `${SKILLS.find((s) => s.id === id.slice(8))?.title ?? 'Mission'} mestret`
  const m: Record<string, string> = {
    'foerste-mission': 'Første mission',
    'perfekt-runde': 'Perfekt runde',
    'lyn': 'Lynhurtig',
    'ti-runder': '10 missioner',
  }
  return m[id] ?? id
}

function MissionCard({ s, index, progress, open, onOpen, focus }: { s: Skill; index: number; progress: ProfileProgress; open: boolean; onOpen: () => void; focus: boolean }) {
  const m = mastery(progress.skills[s.id])
  const lvl = progress.skills[s.id]?.level ?? 1
  const status = m.mastered ? 'Mestret' : m.status === 'paa-vej' ? 'På vej' : m.status === 'i-gang' ? 'I gang' : 'Ny'
  return (
    <button type="button" className={`mission${open ? '' : ' locked'}${m.mastered ? ' mastered' : ''}${focus ? ' focus' : ''}`} disabled={!open} onClick={onOpen} aria-label={`${s.title}. ${open ? `${status}, niveau ${lvl} af ${s.maxLevel}, ${m.pct} procent` : 'Låst'}`}>
      <span className="mission-icon">{open ? <SkillIcon name={s.icon} size={44} /> : <Icon name="lock" size={30} />}</span>
      <span className="mission-body">
        <span className="mission-top">
          <span className="mission-code tabular">{(s.module === 'decimal' ? 'D' : s.module === 'broek' ? 'B' : 'X') + (index + 1)}</span>
          <strong>{s.title}</strong>
          {s.challenge && <span className="tag">Udfordring</span>}
        </span>
        {open ? (
          <>
            <span className={`progress${m.mastered ? ' mastered' : ''}`} aria-hidden="true">
              <span style={{ width: `${m.pct}%` }} />
            </span>
            <span className="mission-meta muted">
              <span className={`status status-${m.status}`}>
                {m.mastered && <Icon name="check" size={14} />} {status}
              </span>
              <span>
                Niveau {lvl}/{s.maxLevel}
              </span>
            </span>
          </>
        ) : (
          <span className="muted mission-locked">Låses op efter: {s.prerequisites.map((p) => SKILLS.find((x) => x.id === p)?.title).join(' + ')}</span>
        )}
      </span>
    </button>
  )
}
