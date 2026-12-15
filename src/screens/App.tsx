import { lazy, Suspense, useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Home } from './Home'
import { Setup } from './Setup'
import { ChildHome } from './ChildHome'
import { GameScreen } from './GameScreen'
import { GameHub } from './GameHub'
import { About } from './About'
import { ErrorBoundary } from './ErrorBoundary'
import { StorageBanner } from './StorageBanner'

const Mentor = lazy(() => import('./mentor/Mentor'))
/** Opgavegeneratorerne og manipulativerne hentes først, når en runde startes (holder startfilen lille). */
const RoundScreen = lazy(() => import('./Round').then((m) => ({ default: m.RoundScreen })))
const Gallery = lazy(() => import('./Gallery'))

export function App() {
  return (
    <HashRouter>
      <ErrorBoundary>
        <ScrollToTop />
        <StorageBanner />
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/opsaet" element={<Setup />} />
            <Route path="/b/:profileId" element={<ChildHome />} />
            <Route path="/b/:profileId/runde/:skillId" element={<RoundScreen />} />
            <Route path="/b/:profileId/spil" element={<GameHub />} />
            <Route path="/b/:profileId/spil/:gameId" element={<GameScreen />} />
            <Route path="/mentor/*" element={<Mentor />} />
            <Route path="/om" element={<About />} />
            <Route path="/galleri" element={<Gallery />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </HashRouter>
  )
}

/** Ny skærm starter altid øverst (hash-ruter bevarer ellers rullepositionen fra forrige skærm). */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export function Loading() {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>Henter …</span>
    </div>
  )
}
