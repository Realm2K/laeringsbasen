import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Home } from './Home'
import { Setup } from './Setup'
import { ChildHome } from './ChildHome'
import { RoundScreen } from './Round'
import { GameScreen } from './GameScreen'
import { About } from './About'
import { ErrorBoundary } from './ErrorBoundary'
import { StorageBanner } from './StorageBanner'

const Mentor = lazy(() => import('./mentor/Mentor'))
const Gallery = lazy(() => import('./Gallery'))

export function App() {
  return (
    <HashRouter>
      <ErrorBoundary>
        <StorageBanner />
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/opsaet" element={<Setup />} />
            <Route path="/b/:profileId" element={<ChildHome />} />
            <Route path="/b/:profileId/runde/:skillId" element={<RoundScreen />} />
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

export function Loading() {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>Henter …</span>
    </div>
  )
}
