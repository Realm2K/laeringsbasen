/**
 * Oplæsning på dansk.
 * - Microsofts neurale stemme, når mentoren har slået den til (se microsoft.ts / voiceConfig.ts).
 * - Ellers enhedens egen danske stemme (Web Speech API). Den bedste stemme vælges automatisk
 *   (fx "Microsoft Christel Online (Natural)" i Edge, "Forbedret"/"Premium" på Apple), eller den mentoren har valgt.
 * Går aldrig ned: findes der ingen stemme, vises tekst + en note til mentoren.
 */
import { broekTilOrd } from '../core/talord'
import { MsSpeechError, msBlocked, playMs, stopMs, type MsError } from './microsoft'
import { microsoftOn, onVoiceConfig, voiceConfig } from './voiceConfig'

type Listener = () => void

let voices: SpeechSynthesisVoice[] = []
let danish: SpeechSynthesisVoice | null = null
let initialized = false
const listeners = new Set<Listener>()
let rate = 0.9
let lastMsError: MsError | null = null

function synth(): SpeechSynthesis | null {
  try {
    return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
  } catch {
    return null
  }
}

/** Alle danske stemmer på enheden, bedste først. */
export function danishVoices(): SpeechSynthesisVoice[] {
  return voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('da')).sort((a, b) => voiceScore(b) - voiceScore(a))
}

/** Naturlige/neurale stemmer lyder langt bedre end de små standardstemmer. */
export function voiceScore(v: { name: string; localService: boolean }): number {
  const n = v.name.toLowerCase()
  let s = 0
  if (/natural|neural|online/.test(n)) s += 4
  if (/premium/.test(n)) s += 3
  if (/enhanced|forbedret/.test(n)) s += 2
  if (/compact|kompakt|espeak/.test(n)) s -= 2
  if (v.localService) s += 1
  return s
}

function pickVoice(): void {
  const s = synth()
  if (s) {
    try {
      voices = s.getVoices()
    } catch {
      voices = []
    }
  }
  const da = danishVoices()
  const wanted = voiceConfig().deviceVoice
  danish = (wanted && da.find((v) => v.name === wanted)) || da[0] || null
  for (const l of listeners) l()
}

export function initSpeech(): void {
  if (initialized) return
  initialized = true
  onVoiceConfig(pickVoice)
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
  if (microsoftOn()) return 'ok'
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

/** Bruges Microsofts stemme lige nu? (Så sendes børnenes navne ikke med – se hello().) */
export function usingCloudVoice(): boolean {
  return microsoftOn()
}

/** "Hej Leonora!" med enhedens stemme. Med Microsofts stemme sendes navnet ikke ud af enheden. */
export function hello(name: string): string {
  return usingCloudVoice() ? 'Hej!' : `Hej ${name}!`
}

/** Seneste fejl fra Microsoft-stemmen (til mentorens indstillinger). */
export function microsoftError(): MsError | null {
  return msBlocked() ?? lastMsError
}

let speaking = false
export function isSpeaking(): boolean {
  return speaking
}

/** Læs tekst højt. Returnerer false hvis det slet ikke kunne lade sig gøre. */
export function speak(text: string, opts: { onEnd?: () => void } = {}): boolean {
  if (!text) {
    opts.onEnd?.()
    return false
  }
  const clean = cleanForSpeech(text)
  if (microsoftOn() && !msBlocked()) {
    stopDevice()
    stopMs()
    speaking = true
    let finished = false
    const end = (): void => {
      if (finished) return
      finished = true
      speaking = false
      opts.onEnd?.()
    }
    playMs(clean, rate, end)
      .then(() => {
        lastMsError = null
      })
      .catch((e: unknown) => {
        lastMsError = e instanceof MsSpeechError ? e.kind : 'net'
        console.warn(`Microsoft-stemmen: ${lastMsError} – bruger enhedens stemme`)
        for (const l of listeners) l()
        // Microsoft svarede ikke (offline, kvote, forkert nøgle): brug enhedens stemme denne gang
        if (!speakDevice(clean, end)) end()
      })
    return true
  }
  stopMs()
  return speakDevice(clean, opts.onEnd)
}

function speakDevice(clean: string, onEnd?: () => void): boolean {
  const s = synth()
  if (!s || !danish) {
    onEnd?.()
    return false
  }
  try {
    s.cancel()
    const u = new SpeechSynthesisUtterance(clean)
    u.voice = danish
    u.lang = danish.lang || 'da-DK'
    u.rate = rate
    u.pitch = 1.05
    speaking = true
    u.onend = () => {
      speaking = false
      onEnd?.()
    }
    u.onerror = () => {
      speaking = false
      onEnd?.()
    }
    s.speak(u)
    return true
  } catch {
    speaking = false
    onEnd?.()
    return false
  }
}

function stopDevice(): void {
  try {
    synth()?.cancel()
  } catch {
    /* ignorer */
  }
}

export function stopSpeaking(): void {
  stopMs()
  stopDevice()
  speaking = false
}

/** Tegn som talesyntesen ellers læser mærkeligt. Brøker skrives som ord ("3/4" → "tre fjerdedele", ikke en dato). */
export function cleanForSpeech(text: string): string {
  return text
    .replace(/(^|[^\d/])(\d{1,3})\/(\d{1,3})(?![\d/])/g, (_, pre: string, t: string, n: string) => `${pre}${broekTilOrd(Number(t), Number(n))}`)
    .replace(/</g, ' mindre end ')
    .replace(/>/g, ' større end ')
    .replace(/=/g, ' er lig med ')
    .replace(/−/g, ' minus ')
    .replace(/\s+/g, ' ')
    .trim()
}
