/** Små, positive lydeffekter (WebAudio). Ingen straf-lyde. Kan slås fra i indstillinger. */
let ctx: AudioContext | null = null
let enabled = true

export function setSoundEnabled(on: boolean): void {
  enabled = on
}

/** Fælles lydkontekst (også til Microsoft-stemmen). Uafhængig af om lydeffekterne er slået til. */
export function audioCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!C) return null
      ctx = new C()
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    return ctx
  } catch {
    return null
  }
}

/**
 * iPad/iPhone: lyd fra Web Audio må først spille efter et tryk. Kaldes ved første tryk på siden.
 * `audioSession.type = 'playback'` (Safari 16.4+) gør, at stemmen også høres, når iPhonen står på lydløs.
 */
export function unlockAudio(): void {
  const c = audioCtx()
  if (!c) return
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } }
    if (nav.audioSession) nav.audioSession.type = 'playback'
  } catch {
    /* ældre Safari */
  }
  try {
    const b = c.createBuffer(1, 1, 22050)
    const src = c.createBufferSource()
    src.buffer = b
    src.connect(c.destination)
    src.start(0)
  } catch {
    /* ignorer */
  }
}

function ac(): AudioContext | null {
  return enabled ? audioCtx() : null
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12): void {
  const c = ac()
  if (!c) return
  try {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = type
    o.frequency.value = freq
    const t0 = c.currentTime + start
    g.gain.setValueAtTime(0, t0)
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    o.connect(g).connect(c.destination)
    o.start(t0)
    o.stop(t0 + dur + 0.05)
  } catch {
    /* ignorer */
  }
}

/** Kort tone, der glider fra én frekvens til en anden (pop, hop, svup). */
function sweep(from: number, to: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.1): void {
  const c = ac()
  if (!c) return
  try {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = type
    const t0 = c.currentTime + start
    o.frequency.setValueAtTime(from, t0)
    o.frequency.exponentialRampToValueAtTime(to, t0 + dur)
    g.gain.setValueAtTime(gain, t0)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    o.connect(g).connect(c.destination)
    o.start(t0)
    o.stop(t0 + dur + 0.05)
  } catch {
    /* ignorer */
  }
}

export const sfx = {
  /** ballon der springer */
  pop(): void {
    sweep(900, 140, 0, 0.12, 'triangle', 0.12)
    tone(1200, 0.02, 0.05, 'square', 0.03)
  },
  /** krokodillen gnasker */
  chomp(): void {
    sweep(220, 110, 0, 0.09, 'square', 0.05)
    sweep(240, 120, 0.14, 0.09, 'square', 0.05)
  },
  /** noget glider på plads */
  place(): void {
    sweep(380, 620, 0, 0.1, 'sine', 0.07)
  },
  /** pakken kører af sted */
  whoosh(): void {
    sweep(300, 900, 0, 0.25, 'sine', 0.05)
  },
  correct(): void {
    tone(660, 0, 0.18)
    tone(880, 0.1, 0.25)
  },
  /** blød "lad os kigge"-lyd – ikke en straf */
  hmm(): void {
    tone(440, 0, 0.18, 'triangle', 0.06)
  },
  tap(): void {
    tone(520, 0, 0.06, 'triangle', 0.05)
  },
  hop(): void {
    tone(500, 0, 0.08, 'sine', 0.06)
    tone(700, 0.05, 0.08, 'sine', 0.05)
  },
  finish(): void {
    ;[523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.3))
  },
  exchange(): void {
    tone(300, 0, 0.1, 'square', 0.04)
    tone(600, 0.08, 0.15, 'square', 0.04)
  },
}
