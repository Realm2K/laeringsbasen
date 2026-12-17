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
import { hello, speak } from '../speech/speech'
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
const GAME_POS: [number, number] = [745, 505]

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
const GAME_POS_P: [number, number] = [505, 520]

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
    const id = window.setTimeout(() => speak(`${hello(profile.name)} ${intro}`), 400)
    return () => window.clearTimeout(id)
  }, [profile.name, autoRead])
  const portrait = useMediaQuery('(max-aspect-ratio: 4/5)')
  const stops = portrait ? STOPS_P : STOPS
  const gamePos = portrait ? GAME_POS_P : GAME_POS
  const openGames = games.filter((g) => gameOpen(g, progress)).length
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
          <button
            type="button"
            className="map-game playground"
            style={at(gamePos)}
            onClick={() => {
              speak('Legepladsen')
              nav(`/b/${profile.id}/spil`)
            }}
            aria-label={`Legepladsen: ${openGames} af ${games.length} spil er åbne`}
          >
            <span className="tent-flag" aria-hidden="true" />
            <span className="tent-roof" aria-hidden="true" />
            <span className="game-icon">
              <SkillIcon name="telt" size={48} />
            </span>
            <span className="game-name">Legepladsen</span>
            <span className="tent-play" aria-hidden="true">
              <Icon name="play" size={18} />
            </span>
          </button>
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
  const rankPct = next ? Math.round(((progress.stars - rank.min) / (next.min - rank.min)) * 100) : 100
  const mastered = skills.filter((s) => mastery(progress.skills[s.id]).mastered)
  const focus = progress.focusSkill && skills.some((s) => s.id === progress.focusSkill) ? progress.focusSkill : null
  const ordered = MODULES.flatMap((m) => skills.filter((s) => s.module === m.id))
  const nextSkill = (focus ? skills.find((s) => s.id === focus) : undefined) ?? ordered.find((s) => isUnlocked(s, ctx) && !mastery(progress.skills[s.id]).mastered) ?? ordered[0]!
  const codeOf = (s: Skill): string => {
    const list = skills.filter((x) => x.module === s.module)
    return (s.module === 'decimal' ? 'D' : s.module === 'broek' ? 'B' : 'X') + (list.indexOf(s) + 1)
  }
  const nm = mastery(progress.skills[nextSkill.id])
  const nLvl = progress.skills[nextSkill.id]?.level ?? 1
  return (
    <div className="page fred-home">
      <header className="topbar fred-top">
        <Link to="/" className="btn btn-icon btn-soft" aria-label="Skift profil">
          <Icon name="home" />
        </Link>
        <Avatar id={profile.avatar} size={48} />
        <div className="fred-id">
          <strong>{profile.name}</strong>
          <span className="muted">Rang: {rank.name}</span>
        </div>
        <span className="spacer" />
        <span className="xp" aria-label={`${progress.stars} XP`}>
          <Icon name="zap" size={20} /> <span className="tabular">{progress.stars}</span> XP
        </span>
        <label className="switch timer-switch" title="Valgfri tidsudfordring">
          <input type="checkbox" checked={progress.timerChallenge} onChange={(e) => setTimerChallenge(profile.id, e.target.checked)} />
          <span className="switch-track" aria-hidden="true" />
          <span className="switch-label">
            <Icon name="timer" size={18} /> Tidsudfordring
          </span>
        </label>
      </header>
      <main className="container fred-main">
        <h1 className="fred-title">Brøk- og decimalbasen</h1>
        <div className="fred-hero">
          <button type="button" className="hero-mission" onClick={() => nav(`/b/${profile.id}/runde/${nextSkill.id}`)} aria-label={`${focus ? 'Dagens fokus' : 'Næste mission'}: start ${nextSkill.title}`}>
            <span className="hero-kicker">
              <Icon name={focus ? 'flag' : 'target'} size={18} /> {focus ? 'Dagens fokus' : 'Næste mission'}
            </span>
            <span className="hero-row">
              <span className="hero-icon">
                <SkillIcon name={nextSkill.icon} size={64} />
              </span>
              <span className="hero-text">
                <span className="mission-code tabular">{codeOf(nextSkill)}</span>
                <strong className="hero-title">{nextSkill.title}</strong>
                <span className="muted">
                  Niveau {nLvl}/{nextSkill.maxLevel} · {nm.pct}% mod mestring
                </span>
              </span>
              <span className="btn btn-primary btn-lg hero-go">
                Start <Icon name="play" size={20} />
              </span>
            </span>
          </button>
          <div className="hero-stats" aria-label="Status">
            <div className="stat">
              <span className="stat-num tabular">
                {mastered.length}
                <small>/{skills.length}</small>
              </span>
              <span className="muted">missioner mestret</span>
            </div>
            <div className="stat">
              <span className="stat-num tabular">{rank.name}</span>
              <span className="rank-track" aria-hidden="true">
                <span style={{ width: `${rankPct}%` }} />
              </span>
              <span className="muted">{next ? `${next.min - progress.stars} XP til ${next.name}` : 'Højeste rang'}</span>
            </div>
          </div>
        </div>
        {MODULES.map((mod) => {
          const list = skills.filter((s) => s.module === mod.id)
          const done = list.filter((s) => mastery(progress.skills[s.id]).mastered).length
          return (
            <section key={mod.id} className={`module module-${mod.id}`} aria-labelledby={`mod-${mod.id}`}>
              <div className="module-head">
                <div>
                  <h2 id={`mod-${mod.id}`}>{mod.title}</h2>
                  <p className="muted module-sub">{mod.sub}</p>
                </div>
                <span className="module-count tabular">
                  {done}/{list.length} mestret
                </span>
              </div>
              <div className="missions">
                {list.map((s) => (
                  <MissionCard key={s.id} s={s} code={codeOf(s)} progress={progress} open={isUnlocked(s, ctx)} onOpen={() => nav(`/b/${profile.id}/runde/${s.id}`)} focus={s.id === focus} />
                ))}
              </div>
            </section>
          )
        })}
        <section className="module module-arena" aria-labelledby="mod-arena">
          <div className="module-head">
            <div>
              <h2 id="mod-arena">Arenaen</h2>
              <p className="muted module-sub">Spil og dueller – mod computeren eller din mentor</p>
            </div>
          </div>
          <div className="missions arena">
            {games.map((g) => {
              const open = gameOpen(g, progress)
              return (
                <button type="button" key={g.id} className={`mission game${open ? '' : ' locked'}`} disabled={!open} onClick={() => nav(`/b/${profile.id}/spil/${g.id}`)}>
                  <span className="mission-icon">{open ? <SkillIcon name={g.icon} size={40} /> : <Icon name="lock" size={28} />}</span>
                  <span className="mission-head">
                    <strong className="mission-title">{g.title}</strong>
                  </span>
                  <span className="mission-desc muted">{open ? g.description : `Låses op efter: ${g.requires.map((r) => SKILLS.find((s) => s.id === r)?.title).join(', ')}`}</span>
                  {open && (
                    <span className="game-go" aria-hidden="true">
                      <Icon name="play" size={16} /> Spil
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </section>
        {progress.badges.length > 0 && (
          <section className="badges module" aria-labelledby="badges-h">
            <div className="module-head">
              <h2 id="badges-h">Badges</h2>
            </div>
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

function MissionCard({ s, code, progress, open, onOpen, focus }: { s: Skill; code: string; progress: ProfileProgress; open: boolean; onOpen: () => void; focus: boolean }) {
  const m = mastery(progress.skills[s.id])
  const lvl = progress.skills[s.id]?.level ?? 1
  const status = m.mastered ? 'Mestret' : m.status === 'paa-vej' ? 'På vej' : m.status === 'i-gang' ? 'I gang' : 'Ny'
  const sClass = m.mastered ? 'mestret' : m.status
  return (
    <button type="button" className={`mission${open ? '' : ' locked'}${m.mastered ? ' mastered' : ''}${focus ? ' focus' : ''}`} disabled={!open} onClick={onOpen} aria-label={`${s.title}. ${open ? `${status}, niveau ${lvl} af ${s.maxLevel}, ${m.pct} procent` : 'Låst'}`}>
      <span className="mission-icon">{open ? <SkillIcon name={s.icon} size={40} /> : <Icon name="lock" size={28} />}</span>
      <span className="mission-head">
        <span className="mission-code tabular">{code}</span>
        {s.challenge && <span className="tag">Udfordring</span>}
        <span className="spacer" />
        {open ? (
          <span className={`status-chip s-${sClass}`}>
            {m.mastered && <Icon name="check" size={14} strokeWidth={3} />}
            {focus && !m.mastered && <Icon name="flag" size={14} />}
            {status}
          </span>
        ) : (
          <span className="status-chip s-locked">
            <Icon name="lock" size={12} /> Låst
          </span>
        )}
      </span>
      <strong className="mission-title">{s.title}</strong>
      {open ? (
        <span className="mission-foot">
          <span className={`progress${m.mastered ? ' mastered' : ''}`} aria-hidden="true">
            <span style={{ width: `${m.pct}%` }} />
          </span>
          <span className="mission-lvl muted tabular">
            Niveau {lvl}/{s.maxLevel}
          </span>
        </span>
      ) : (
        <span className="mission-foot muted mission-locked">Kræver: {s.prerequisites.map((p) => SKILLS.find((x) => x.id === p)?.title).join(' + ')}</span>
      )}
    </button>
  )
}
