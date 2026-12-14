import { useEffect, useState } from 'react'
import { initSpeech, onSpeechChange, speak, speechState, type SpeechState } from '../speech/speech'
import { Icon } from './Icon'

export function useSpeechState(): SpeechState {
  const [s, setS] = useState<SpeechState>(() => {
    initSpeech()
    return speechState()
  })
  useEffect(() => onSpeechChange(() => setS(speechState())), [])
  return s
}

/** Tydelig højttaler-knap. Skjules ikke, selvom tale mangler – så viser den en note. */
export function SpeakButton({ text, big, label = 'Læs højt' }: { text: string; big?: boolean; label?: string }) {
  const state = useSpeechState()
  const [busy, setBusy] = useState(false)
  if (state !== 'ok') return null
  return (
    <button
      type="button"
      className={`btn btn-icon speak-btn${big ? ' big' : ''}${busy ? ' busy' : ''}`}
      onClick={() => {
        setBusy(true)
        speak(text, { onEnd: () => setBusy(false) })
      }}
      aria-label={label}
      title={label}
    >
      <Icon name="speaker" />
    </button>
  )
}

const NOTE_KEY = 'laeringsbasen:speechnote-ok'

/** Note til mentoren hvis der ikke er en dansk stemme. Skjules permanent på enheden, når der trykkes OK. */
export function SpeechNote() {
  const state = useSpeechState()
  const [hide, setHide] = useState(() => {
    try {
      return localStorage.getItem(NOTE_KEY) === '1'
    } catch {
      return false
    }
  })
  if (state === 'ok' || hide) return null
  return (
    <div className="banner speech-note" role="note">
      <Icon name="info" />
      <span>
        {state === 'unsupported'
          ? 'Note til mentoren: Denne browser kan ikke læse højt. Læs instruktionerne højt for barnet.'
          : 'Note til mentoren: Der er ingen dansk stemme på enheden, så teksten læses ikke op. På iPad: Indstillinger → Tilgængelighed → Oplæst indhold → Stemmer → Dansk.'}
      </span>
      <button type="button" className="btn btn-ghost" onClick={() => {
          setHide(true)
          try {
            localStorage.setItem(NOTE_KEY, '1')
          } catch {
            /* ignorer */
          }
        }}>
        OK
      </button>
    </div>
  )
}
