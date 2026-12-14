/**
 * Oplæsning med Web Speech API på dansk (da-DK).
 * Går aldrig ned: findes der ingen dansk stemme, vises tekst + en note til mentoren.
 */
type Listener = () => void

let voices: SpeechSynthesisVoice[] = []
let danish: SpeechSynthesisVoice | null = null
let initialized = false
const listeners = new Set<Listener>()
let rate = 0.9

function synth(): SpeechSynthesis | null {
  try {
    return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
  } catch {
    return null
  }
}

function pickVoice(): void {
  const s = synth()
  if (!s) return
  try {
    voices = s.getVoices()
  } catch {
    voices = []
  }
  const da = voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('da'))
  danish = da.find((v) => v.localService) ?? da[0] ?? null
  for (const l of listeners) l()
}

export function initSpeech(): void {
  if (initialized) return
  initialized = true
  const s = synth()
  if (!s) return
  pickVoice()
  try {
    s.addEventListener('voiceschanged', pickVoice)
  } catch {
    /* ældre browsere */
  }
}

export type SpeechState = 'ok' | 'no-danish' | 'unsupported'

export function speechState(): SpeechState {
  if (!synth()) return 'unsupported'
  return danish ? 'ok' : 'no-danish'
}

export function onSpeechChange(l: Listener): () => void {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function setRate(r: number): void {
  rate = r
}

let speaking = false
export function isSpeaking(): boolean {
  return speaking
}

/** Læs tekst højt. Returnerer false hvis det ikke kunne lade sig gøre. */
export function speak(text: string, opts: { onEnd?: () => void } = {}): boolean {
  const s = synth()
  if (!s || !danish || !text) {
    opts.onEnd?.()
    return false
  }
  try {
    s.cancel()
    const u = new SpeechSynthesisUtterance(cleanForSpeech(text))
    u.voice = danish
    u.lang = danish.lang || 'da-DK'
    u.rate = rate
    u.pitch = 1.05
    speaking = true
    u.onend = () => {
      speaking = false
      opts.onEnd?.()
    }
    u.onerror = () => {
      speaking = false
      opts.onEnd?.()
    }
    s.speak(u)
    return true
  } catch {
    speaking = false
    opts.onEnd?.()
    return false
  }
}

export function stopSpeaking(): void {
  try {
    synth()?.cancel()
  } catch {
    /* ignorer */
  }
  speaking = false
}

/** Tegn som talesyntesen ellers læser mærkeligt. */
export function cleanForSpeech(text: string): string {
  return text
    .replace(/</g, ' mindre end ')
    .replace(/>/g, ' større end ')
    .replace(/=/g, ' er lig med ')
    .replace(/−/g, ' minus ')
    .replace(/\s+/g, ' ')
    .trim()
}
