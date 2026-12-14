import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { MISCONCEPTIONS } from '../../core/misconceptions'
import { type MasteryStatus, isUnlocked, mastery, topMisconceptions } from '../../engine/progression'
import { formatDuration, formatRelative, formatDate, parentMessage } from '../../engine/report'
import { Avatar } from '../../components/art'
import { Icon } from '../../components/Icon'
import { WORLD_NAMES } from '../../components/ProfileForm'
import { skillsFor } from '../../skills'
import { setFocus, setLevel, setSkipped, setTimerChallenge, setUnlocked } from '../../storage/actions'
import { emptyProgress } from '../../storage/schema'
import { useData } from '../../storage/store'

export const STATUS_LABEL: Record<MasteryStatus, string> = {
  ny: 'Ikke startet',
  'i-gang': 'I gang',
  'paa-vej': 'På vej',
  mestret: 'Sikker',
}

function misName(id: string): { navn: string; mentor: string } {
  const m = MISCONCEPTIONS[id as keyof typeof MISCONCEPTIONS]
  return m ? { navn: m.navn, mentor: m.mentor } : { navn: id, mentor: '' }
}

export function MasteryBar({ pct, status }: { pct: number; status: MasteryStatus }) {
  return (
    <div className={`mbar s-${status}`}>
      <div className="mbar-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`${STATUS_LABEL[status]}, ${pct} %`}>
        <div className="mbar-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="mbar-label">
        {status === 'mestret' && <Icon name="check" size={16} />} {STATUS_LABEL[status]}
      </span>
    </div>
  )
}

export function Overview() {
  const data = useData((d) => d)
  const now = Date.now()
  if (data.profiles.length === 0) {
    return (
      <div className="empty card">
        <h1>Velkommen, mentor</h1>
        <p>Der er ingen profiler endnu. Opret en profil for hvert barn – navn, avatar og hvilken verden barnet skal øve i.</p>
        <Link to="/mentor/profiler" className="btn btn-primary">
          <Icon name="plus" /> Opret profil
        </Link>
      </div>
    )
  }
  return (
    <>
      <h1>Overblik</h1>
      <p className="muted">Hvert barn har sin egen side. Børnene sammenlignes ikke – kun med sig selv.</p>
      <div className="ov-grid">
        {data.profiles.map((p) => {
          const pr = data.progress[p.id] ?? emptyProgress()
          const skills = skillsFor(p.world)
          const ms = skills.map((s) => mastery(pr.skills[s.id]))
          const done = ms.filter((m) => m.mastered).length
          const top = topMisconceptions(pr.misconceptions, 3)
          return (
            <article key={p.id} className="card ov-card">
              <header className="ov-head">
                <Avatar id={p.avatar} size={64} />
                <div>
                  <h2>{p.name}</h2>
                  <p className="muted small">{WORLD_NAMES[p.world].title}</p>
                </div>
              </header>
              <dl className="ov-stats">
                <div>
                  <dt>Sidst aktiv</dt>
                  <dd>{formatRelative(pr.lastActive, now)}</dd>
                </div>
                <div>
                  <dt>Tid i alt</dt>
                  <dd>{formatDuration(pr.timeMs)}</dd>
                </div>
                <div>
                  <dt>Runder</dt>
                  <dd>{pr.rounds}</dd>
                </div>
                <div>
                  <dt>Sikre færdigheder</dt>
                  <dd>
                    {done} af {skills.length}
                  </dd>
                </div>
              </dl>
              <ul className="ov-skills" aria-label="Færdigheder">
                {skills.map((s, i) => (
                  <li key={s.id}>
                    <span className="ov-skill-name">{s.mentorTitle}</span>
                    <MasteryBar pct={ms[i]!.pct} status={ms[i]!.status} />
                  </li>
                ))}
              </ul>
              <h3 className="h-small">Typiske fejl</h3>
              {top.length === 0 ? (
                <p className="muted small">Ingen mønstre endnu.</p>
              ) : (
                <ul className="ov-mis">
                  {top.map((m) => (
                    <li key={m.id}>
                      <strong>{misName(m.id).navn}</strong> <span className="muted">({m.count}×)</span>
                    </li>
                  ))}
                </ul>
              )}
              <Link to={`/mentor/barn/${p.id}`} className="btn btn-primary">
                Se {p.name}s side <Icon name="next" />
              </Link>
            </article>
          )
        })}
      </div>
    </>
  )
}

export function ChildDetail() {
  const { profileId = '' } = useParams()
  const data = useData((d) => d)
  const [copied, setCopied] = useState(false)
  const [showMsg, setShowMsg] = useState(false)
  const p = data.profiles.find((x) => x.id === profileId)
  if (!p) return <Navigate to="/mentor" replace />
  const pr = data.progress[p.id] ?? emptyProgress()
  const skills = skillsFor(p.world)
  const now = Date.now()
  const msg = parentMessage(p, pr, data.sessions, now)
  const sessions = data.sessions.filter((s) => s.profileId === p.id).slice(-12).reverse()
  const mis = topMisconceptions(pr.misconceptions, 8)
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(msg)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setShowMsg(true)
    }
  }
  return (
    <>
      <Link to="/mentor" className="btn btn-ghost">
        <Icon name="back" /> Overblik
      </Link>
      <header className="child-head">
        <Avatar id={p.avatar} size={72} />
        <div>
          <h1>{p.name}</h1>
          <p className="muted">
            {WORLD_NAMES[p.world].title} · sidst aktiv: {formatRelative(pr.lastActive, now).toLowerCase()} · {formatDuration(pr.timeMs)} i alt
          </p>
        </div>
      </header>

      <section className="card">
        <h2>Færdigheder</h2>
        <p className="muted small">“Dagens fokus” vises med et flag på barnets kort. “Lås op” åbner en bane før tid; “Spring over” tæller den som klaret. Niveau 1 er lettest.</p>
        <div className="skill-table" role="table" aria-label="Færdigheder">
          <div className="st-row st-head" role="row">
            <span role="columnheader">Færdighed</span>
            <span role="columnheader">Status</span>
            <span role="columnheader">Niveau</span>
            <span role="columnheader">Styring</span>
          </div>
          {skills.map((s) => {
            const st = pr.skills[s.id]
            const m = mastery(st)
            const lvl = st?.level ?? 1
            const open = isUnlocked(s, { skills: pr.skills, unlocked: pr.unlocked, skipped: pr.skipped })
            const focus = pr.focusSkill === s.id
            const skipped = pr.skipped.includes(s.id)
            return (
              <div className="st-row" role="row" key={s.id}>
                <span role="cell" className="st-name">
                  <strong>{s.mentorTitle}</strong>
                  <span className="muted small">
                    {st?.attempts.length ?? 0} opgaver · {m.correct}/10 uden hjælp · {m.days} {m.days === 1 ? 'dag' : 'dage'}
                    {!open && ' · låst'}
                  </span>
                </span>
                <span role="cell">
                  <MasteryBar pct={m.pct} status={m.status} />
                </span>
                <span role="cell" className="st-level">
                  <button type="button" className="btn btn-icon btn-soft" aria-label={`Sænk niveau for ${s.mentorTitle}`} disabled={lvl <= 1} onClick={() => setLevel(p.id, s.id, lvl - 1)}>
                    <Icon name="minus" size={18} />
                  </button>
                  <span className="tabular" aria-label={`Niveau ${lvl} af ${s.maxLevel}`}>
                    {lvl}/{s.maxLevel}
                  </span>
                  <button type="button" className="btn btn-icon btn-soft" aria-label={`Hæv niveau for ${s.mentorTitle}`} disabled={lvl >= s.maxLevel} onClick={() => setLevel(p.id, s.id, lvl + 1)}>
                    <Icon name="plus" size={18} />
                  </button>
                </span>
                <span role="cell" className="st-ctrl">
                  <button type="button" className={`chip${focus ? ' on' : ''}`} aria-pressed={focus} onClick={() => setFocus(p.id, focus ? null : s.id)}>
                    <Icon name="flag" size={16} /> Dagens fokus
                  </button>
                  <button type="button" className={`chip${pr.unlocked.includes(s.id) ? ' on' : ''}`} aria-pressed={pr.unlocked.includes(s.id)} onClick={() => setUnlocked(p.id, s.id, !pr.unlocked.includes(s.id))}>
                    <Icon name="lock" size={16} /> Lås op
                  </button>
                  <button type="button" className={`chip${skipped ? ' on' : ''}`} aria-pressed={skipped} onClick={() => setSkipped(p.id, s.id, !skipped)}>
                    <Icon name="next" size={16} /> Spring over
                  </button>
                </span>
              </div>
            )
          })}
        </div>
        {p.world === 'brok-decimal' && (
          <label className="switch-row">
            <input type="checkbox" checked={pr.timerChallenge} onChange={(e) => setTimerChallenge(p.id, e.target.checked)} />
            <span>Tillad tidsudfordring (valgfri “lyn-bonus” – barnet slår den selv til)</span>
          </label>
        )}
      </section>

      <section className="card">
        <h2>Misforståelser</h2>
        {mis.length === 0 ? (
          <p className="muted">Ingen registreret endnu. De dukker op, når barnet vælger et svar, der afslører en typisk fejl.</p>
        ) : (
          <ul className="mis-list">
            {mis.map((m) => (
              <li key={m.id}>
                <div className="mis-head">
                  <strong>{misName(m.id).navn}</strong>
                  <span className="muted small">
                    {m.count}× · senest {formatRelative(m.last, now).toLowerCase()}
                  </span>
                </div>
                <p>{misName(m.id).mentor}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <div className="row-between">
          <h2>Seneste aktivitet</h2>
          <div className="btn-row">
            <button type="button" className="btn btn-soft" onClick={() => setShowMsg((v) => !v)}>
              <Icon name="eye" /> {showMsg ? 'Skjul besked' : 'Vis besked til forældre'}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void copy()}>
              <Icon name="copy" /> {copied ? 'Kopieret!' : 'Kopiér besked'}
            </button>
          </div>
        </div>
        {showMsg && <textarea className="input msg-box" readOnly value={msg} rows={12} aria-label="Besked til forældre" onFocus={(e) => e.currentTarget.select()} />}
        {sessions.length === 0 ? (
          <p className="muted">Ingen runder endnu.</p>
        ) : (
          <table className="log-table">
            <thead>
              <tr>
                <th>Dato</th>
                <th>Aktivitet</th>
                <th>Rigtige</th>
                <th>Tid</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td>{formatDate(s.start)}</td>
                  <td>
                    {s.kind === 'spil' ? 'Spil: ' : ''}
                    {s.title}
                  </td>
                  <td className="tabular">
                    {s.correct}/{s.total}
                  </td>
                  <td>{formatDuration(s.end - s.start)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}
