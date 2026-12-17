import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Avatar } from '../components/art'
import { Icon } from '../components/Icon'
import { WORLD_NAMES } from '../components/ProfileForm'
import { useWorldTheme } from '../components/WorldTheme'
import { hello, initSpeech, speak } from '../speech/speech'
import { useData } from '../storage/store'
import { Logo } from '../components/Logo'

export function Home() {
  useWorldTheme(null)
  const data = useData((d) => d)
  const nav = useNavigate()
  if (!data.pinHash) return <Navigate to="/opsaet" replace />
  return (
    <div className="page home">
      <header className="topbar">
        <Logo />
        <span className="spacer" />
        <Link to="/om" className="btn btn-ghost">
          <Icon name="info" /> Om siden
        </Link>
        <Link to="/mentor" className="btn btn-ghost" aria-label="Mentor (kræver PIN)">
          <Icon name="lock" /> Mentor
        </Link>
      </header>
      <main className="container home-main">
        <h1 className="home-title">Hvem skal lære i dag?</h1>
        {data.profiles.length === 0 ? (
          <div className="empty card">
            <p>Der er ingen profiler endnu. Mentoren opretter dem under Mentor → Profiler.</p>
            <Link to="/mentor/profiler" className="btn btn-primary">
              <Icon name="users" /> Opret en profil
            </Link>
          </div>
        ) : (
          <ul className="profile-cards" role="list">
            {data.profiles.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className={`profile-card w-${p.world}`}
                  onClick={() => {
                    initSpeech()
                    if (p.world === 'smaa-tal') speak(hello(p.name))
                    nav(`/b/${p.id}`)
                  }}
                >
                  <Avatar id={p.avatar} size={128} />
                  <span className="pc-name">{p.name}</span>
                  <span className="pc-world">{WORLD_NAMES[p.world].title}</span>
                  <span className="pc-stat tabular" aria-hidden="true">
                    {p.world === 'smaa-tal' ? <Icon name="star" size={18} /> : <Icon name="zap" size={18} />}
                    {data.progress[p.id]?.stars ?? 0} {p.world === 'smaa-tal' ? 'stjerner' : 'XP'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
      <footer className="home-foot">
        <Icon name="lock" size={14} /> Alt gemmes kun på denne enhed. Ingen konti, ingen reklamer, ingen sporing.
      </footer>
    </div>
  )
}
