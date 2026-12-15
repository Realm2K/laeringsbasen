/** Leonoras legeplads: alle spil som store, tegnede fliser. Låste spil viser, hvilken bane der låser dem op. */
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Avatar } from '../components/art'
import { Icon } from '../components/Icon'
import { SpeakButton, SpeechNote } from '../components/SpeakButton'
import { useWorldTheme } from '../components/WorldTheme'
import { GameArt } from '../games/art'
import { GAMES, skillsFor } from '../skills'
import { emptyProgress } from '../storage/schema'
import { useData } from '../storage/store'
import { speak } from '../speech/speech'
import { gameOpen } from './ChildHome'

export function GameHub() {
  const { profileId } = useParams()
  const data = useData((d) => d)
  const profile = data.profiles.find((p) => p.id === profileId)
  useWorldTheme(profile?.world ?? null)
  const nav = useNavigate()
  if (!profile) return <Navigate to="/" replace />
  if (profile.world !== 'smaa-tal') return <Navigate to={`/b/${profile.id}`} replace />
  const progress = data.progress[profile.id] ?? emptyProgress()
  const games = GAMES.filter((g) => g.world === 'smaa-tal')
  const stops = skillsFor('smaa-tal')
  const intro = 'Legepladsen. Tryk på et spil.'
  const best = (title: string): number =>
    data.sessions.reduce((m, s) => (s.profileId === profile.id && s.kind === 'spil' && s.title === title ? Math.max(m, s.stars) : m), 0)
  return (
    <div className="page leo-home game-hub">
      <header className="topbar leo-top">
        <Link to={`/b/${profile.id}`} className="btn btn-icon btn-soft" aria-label="Tilbage til kortet">
          <Icon name="map" />
        </Link>
        <Avatar id={profile.avatar} size={52} />
        <strong className="leo-name">Legepladsen</strong>
        <span className="spacer" />
        <span className="star-count" aria-label={`${progress.stars} stjerner`}>
          <Icon name="star" size={28} style={{ color: '#f5b400' }} /> <span className="tabular">{progress.stars}</span>
        </span>
        <SpeakButton text={intro} big />
      </header>
      <SpeechNote />
      <main className="container hub-main">
        <ul className="hub-grid" role="list">
          {games.map((g) => {
            const open = gameOpen(g, progress)
            const need = g.requires.map((r) => stops.findIndex((s) => s.id === r) + 1).filter((n) => n > 0)
            return (
              <li key={g.id}>
                <button
                  type="button"
                  className={`hub-tile${open ? '' : ' locked'}`}
                  onClick={() => {
                    if (!open) {
                      speak(`${g.title} er låst endnu. Den åbner, når du har øvet dig på bane ${need.join(' og ')}.`)
                      return
                    }
                    speak(g.title)
                    nav(`/b/${profile.id}/spil/${g.id}`)
                  }}
                  aria-label={`${g.title}${open ? (best(g.title) ? `, bedste: ${best(g.title)} af 3 stjerner` : '') : ' (låst)'}`}
                >
                  <span className="hub-art">
                    <GameArt id={g.id} />
                    {!open && (
                      <span className="hub-lock" aria-hidden="true">
                        <Icon name="lock" size={30} />
                      </span>
                    )}
                  </span>
                  <span className="hub-body">
                    <span className="hub-name">{g.title}</span>
                    <span className="hub-foot">
                      {open && (
                        <span className="hub-stars" aria-hidden="true">
                          {[0, 1, 2].map((i) => (
                            <Icon key={i} name="star" size={22} style={{ color: i < best(g.title) ? '#f5b400' : '#e6dccb' }} />
                          ))}
                        </span>
                      )}
                      {open ? (
                        <span className="hub-play" aria-hidden="true">
                          <Icon name="play" size={22} />
                        </span>
                      ) : (
                        <span className="hub-need" aria-hidden="true">
                          <Icon name="lock" size={14} /> Bane {need.join(' + ')}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </main>
    </div>
  )
}
