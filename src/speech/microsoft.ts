/**
 * Microsofts neurale danske stemme (Azure AI Speech, REST).
 * - Kun når mentoren har slået den til og indtastet sin egen nøgle (se voiceConfig.ts).
 * - Kun selve teksten, der skal læses op, sendes. Ingen navne, svar eller resultater.
 * - Lyden gemmes på enheden (Cache Storage), så en sætning kun hentes én gang og virker uden net bagefter.
 * - Afspilles med Web Audio (låses op ved første tryk), så auto-oplæsning virker på iPad.
 */
import { audioCtx } from './sound'
import { onVoiceConfig, voiceConfig, type VoiceConfig } from './voiceConfig'

export type MsError = 'noegle' | 'kvote' | 'net' | 'lyd'

export class MsSpeechError extends Error {
  kind: MsError
  status?: number
  constructor(kind: MsError, status?: number) {
    super(kind)
    this.kind = kind
    this.status = status
  }
}

const CACHE = 'laeringsbasen-stemme-v1'
const MAX_CACHED = 2500
const memory = new Map<string, ArrayBuffer>()

/** Fejl, der skal give pause: forkert nøgle (til indstillingerne ændres), kvote/offline (kort pause). */
let blockedUntil = 0
let blockedKind: MsError | null = null
onVoiceConfig(() => {
  blockedUntil = 0
  blockedKind = null
})

export function msBlocked(): MsError | null {
  return Date.now() < blockedUntil ? blockedKind : null
}

/** Taletempo 0,6–1,2 → SSML-procent (−40 % … +20 %). */
export function rateToPercent(rate: number): string {
  const p = Math.round((rate - 1) * 100)
  return `${p >= 0 ? '+' : ''}${p}%`
}

function escapeXml(t: string): string {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

export function buildSsml(text: string, voice: string, rate: number): string {
  return `<speak version='1.0' xml:lang='da-DK'><voice name='${voice}'><prosody rate='${rateToPercent(rate)}'>${escapeXml(text)}</prosody></voice></speak>`
}

export function endpoint(region: string): string {
  return `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`
}

function cacheUrl(text: string, voice: string, rate: number): string {
  return `https://stemme.laeringsbasen.invalid/${voice}/${rateToPercent(rate)}/${encodeURIComponent(text)}`
}

async function fromCache(url: string): Promise<ArrayBuffer | null> {
  const m = memory.get(url)
  if (m) return m
  try {
    if (typeof caches === 'undefined') return null
    const c = await caches.open(CACHE)
    const r = await c.match(url)
    if (!r) return null
    const buf = await r.arrayBuffer()
    memory.set(url, buf)
    return buf
  } catch {
    return null
  }
}

let puts = 0
async function toCache(url: string, buf: ArrayBuffer): Promise<void> {
  memory.set(url, buf)
  if (memory.size > 200) memory.delete(memory.keys().next().value as string)
  try {
    if (typeof caches === 'undefined') return
    const c = await caches.open(CACHE)
    await c.put(url, new Response(buf.slice(0), { headers: { 'Content-Type': 'audio/mpeg' } }))
    if (++puts % 50 === 0) {
      const keys = await c.keys()
      for (const k of keys.slice(0, Math.max(0, keys.length - MAX_CACHED))) await c.delete(k)
    }
  } catch {
    /* fuld eller ikke tilgængelig – så hentes lyden igen næste gang */
  }
}

/** Antal gemte sætninger (til mentorens indstillinger). */
export async function cachedCount(): Promise<number> {
  try {
    if (typeof caches === 'undefined') return memory.size
    return (await (await caches.open(CACHE)).keys()).length
  } catch {
    return memory.size
  }
}

export async function clearCache(): Promise<void> {
  memory.clear()
  try {
    if (typeof caches !== 'undefined') await caches.delete(CACHE)
  } catch {
    /* ignorer */
  }
}

/** Hent lyden for en tekst (fra enheden, ellers fra Microsoft). Kaster MsSpeechError. */
export async function synthesize(text: string, rate: number, cfg: VoiceConfig = voiceConfig()): Promise<ArrayBuffer> {
  const url = cacheUrl(text, cfg.msVoice, rate)
  const hit = await fromCache(url)
  if (hit) return hit
  const blocked = msBlocked()
  if (blocked) throw new MsSpeechError(blocked)
  let res: Response
  try {
    res = await fetch(endpoint(cfg.msRegion), {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': cfg.msKey,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      },
      body: buildSsml(text, cfg.msVoice, rate),
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
  } catch {
    block('net', 20_000)
    throw new MsSpeechError('net')
  }
  if (res.status === 401 || res.status === 403) {
    block('noegle', 24 * 3600_000)
    throw new MsSpeechError('noegle', res.status)
  }
  if (res.status === 429) {
    block('kvote', 30_000)
    throw new MsSpeechError('kvote', res.status)
  }
  if (!res.ok) {
    block('net', 10_000)
    throw new MsSpeechError('net', res.status)
  }
  const buf = await res.arrayBuffer()
  if (buf.byteLength < 100) throw new MsSpeechError('lyd')
  await toCache(url, buf)
  return buf
}

function block(kind: MsError, ms: number): void {
  blockedKind = kind
  blockedUntil = Date.now() + ms
}

// ───────────── Afspilning ─────────────

let current: { src: AudioBufferSourceNode; done: () => void } | null = null
let token = 0

/** Stop det, der spiller nu (og glem hentninger, der stadig er undervejs). */
export function stopMs(): void {
  token++
  const c = current
  current = null
  if (c) {
    try {
      c.src.onended = null
      c.src.stop()
    } catch {
      /* allerede stoppet */
    }
    c.done()
  }
}

/**
 * Læs op med Microsoft-stemmen. `onEnd` kaldes præcis én gang (også ved stop).
 * Afviser med MsSpeechError, hvis lyden ikke kunne hentes eller spilles – så kan kalderen bruge enhedens stemme.
 */
export async function playMs(text: string, rate: number, onEnd: () => void): Promise<void> {
  stopMs()
  const my = ++token
  const buf = await synthesize(text, rate)
  if (my !== token) {
    onEnd()
    return
  }
  const c = audioCtx()
  if (!c) throw new MsSpeechError('lyd')
  if (c.state !== 'running') {
    // endnu ikke låst op af et tryk: vent kort, ellers lad enhedens stemme prøve
    await Promise.race([c.resume().catch(() => {}), new Promise((r) => setTimeout(r, 300))])
    if ((c.state as string) !== 'running') throw new MsSpeechError('lyd')
  }
  let audio: AudioBuffer
  try {
    audio = await c.decodeAudioData(buf.slice(0))
  } catch {
    throw new MsSpeechError('lyd')
  }
  if (my !== token) {
    onEnd()
    return
  }
  const src = c.createBufferSource()
  src.buffer = audio
  src.connect(c.destination)
  let ended = false
  const done = (): void => {
    if (ended) return
    ended = true
    if (current?.src === src) current = null
    onEnd()
  }
  src.onended = done
  current = { src, done }
  src.start(0)
}

export function msPlaying(): boolean {
  return current !== null
}
