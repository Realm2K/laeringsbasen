import { useCallback, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import { Icon, type IconName } from '../../components/Icon'
import { Logo } from '../../components/Logo'
import { PinPad } from '../../components/PinPad'
import { SpeechNote } from '../../components/SpeakButton'
import { useWorldTheme } from '../../components/WorldTheme'
import { checkPin } from '../../storage/actions'
import { useData } from '../../storage/store'
import { Overview, ChildDetail } from './Overview'
import { Profiles } from './Profiles'
import { Board } from './Board'
import { PrintSheets } from './Print'
import { DataPage } from './DataPage'
import { Guide } from './Guide'

const KEY = 'laeringsbasen:mentor-open'

function isOpen(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/mentor', label: 'Overblik', icon: 'chart', end: true },
  { to: '/mentor/profiler', label: 'Profiler', icon: 'users' },
  { to: '/mentor/tavle', label: 'Forklar', icon: 'board' },
  { to: '/mentor/print', label: 'Print', icon: 'print' },
  { to: '/mentor/data', label: 'Data og indstillinger', icon: 'gear' },
  { to: '/mentor/guide', label: 'Guide', icon: 'book' },
]

export default function Mentor() {
  useWorldTheme(null)
  const pinHash = useData((d) => d.pinHash)
  const [open, setOpen] = useState(isOpen)
  const [err, setErr] = useState<string | null>(null)
  const onPin = useCallback((pin: string) => {
    if (checkPin(pin)) {
      try {
        sessionStorage.setItem(KEY, '1')
      } catch {
        /* privat tilstand – så spørges der igen */
      }
      setOpen(true)
      setErr(null)
    } else setErr('Den PIN passer ikke. Prøv igen.')
  }, [])
  const lock = (): void => {
    try {
      sessionStorage.removeItem(KEY)
    } catch {
      /* ignorer */
    }
    setOpen(false)
  }

  if (!open && pinHash) {
    return (
      <div className="page mentor-gate">
        <header className="topbar">
          <Link to="/" className="btn btn-ghost">
            <Icon name="back" /> Tilbage
          </Link>
        </header>
        <main className="container narrow">
          <div className="card gate-card">
            <PinPad title="Mentor – skriv din PIN" onComplete={onPin} error={err} />
            <p className="muted small">Har du glemt din PIN? Den kan nulstilles ved at slette sidens data i browseren – så forsvinder alle fremskridt også. Tag derfor gerne en sikkerhedskopi under “Data”.</p>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="page mentor">
      <header className="topbar mentor-top">
        <Link to="/" className="btn btn-ghost" aria-label="Til forsiden">
          <Icon name="home" />
        </Link>
        <Logo />
        <span className="mentor-tag">Mentor</span>
        <span className="spacer" />
        <button type="button" className="btn btn-soft" onClick={lock}>
          <Icon name="lock" /> Lås
        </button>
      </header>
      <nav className="mentor-nav" aria-label="Mentor-menu">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `mentor-tab${isActive ? ' active' : ''}`}>
            <Icon name={n.icon} size={20} /> <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
      <main className="container mentor-main">
        <SpeechNote />
        <Routes>
          <Route index element={<Overview />} />
          <Route path="barn/:profileId" element={<ChildDetail />} />
          <Route path="profiler" element={<Profiles />} />
          <Route path="tavle" element={<Board />} />
          <Route path="print" element={<PrintSheets />} />
          <Route path="data" element={<DataPage />} />
          <Route path="guide" element={<Guide />} />
        </Routes>
      </main>
    </div>
  )
}
