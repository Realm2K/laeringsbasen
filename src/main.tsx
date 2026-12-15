import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'
import './styles/app.css'
import './styles/manip.css'
import './styles/games.css'
import './styles/print.css'
import { App } from './screens/App'
import { loadData, getData } from './storage/store'
import { initSpeech, setRate } from './speech/speech'
import { setSoundEnabled } from './speech/sound'
import { registerSW } from './pwa'

loadData()
initSpeech()
const s = getData().settings
setSoundEnabled(s.sound)
setRate(s.speechRate / 10)
registerSW()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
