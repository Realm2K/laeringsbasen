/**
 * Valg af stemme. Gemmes for sig selv på enheden (ikke i børnenes data), så nøglen aldrig kommer med i en sikkerhedskopi.
 * - 'enhed': enhedens indbyggede danske stemme (Web Speech API). Standard – ingen kald ud af enheden.
 * - 'microsoft': Microsofts neurale danske stemme via mentorens egen Azure Speech-nøgle.
 */
export type Engine = 'enhed' | 'microsoft'
export type MsVoice = 'da-DK-ChristelNeural' | 'da-DK-JeppeNeural'

export interface VoiceConfig {
  engine: Engine
  /** navnet på den valgte enhedsstemme (tom = vælg den bedste automatisk) */
  deviceVoice: string
  msKey: string
  msRegion: string
  msVoice: MsVoice
}

export const MS_VOICES: { id: MsVoice; name: string }[] = [
  { id: 'da-DK-ChristelNeural', name: 'Christel (kvinde)' },
  { id: 'da-DK-JeppeNeural', name: 'Jeppe (mand)' },
]

/** Azure-områder med neurale stemmer – koden står under "Nøgler og slutpunkt" → "Placering/område" i Azure. */
export const MS_REGIONS: { id: string; name: string }[] = [
  { id: 'northeurope', name: 'Nordeuropa (northeurope)' },
  { id: 'westeurope', name: 'Vesteuropa (westeurope)' },
  { id: 'swedencentral', name: 'Sverige (swedencentral)' },
  { id: 'norwayeast', name: 'Norge (norwayeast)' },
  { id: 'germanywestcentral', name: 'Tyskland (germanywestcentral)' },
  { id: 'francecentral', name: 'Frankrig (francecentral)' },
  { id: 'uksouth', name: 'Storbritannien (uksouth)' },
  { id: 'switzerlandnorth', name: 'Schweiz (switzerlandnorth)' },
  { id: 'eastus', name: 'USA øst (eastus)' },
  { id: 'westus2', name: 'USA vest (westus2)' },
]

const KEY = 'laeringsbasen:stemme'
const DEFAULT: VoiceConfig = { engine: 'enhed', deviceVoice: '', msKey: '', msRegion: 'northeurope', msVoice: 'da-DK-ChristelNeural' }

let cfg: VoiceConfig = load()
const listeners = new Set<() => void>()

function load(): VoiceConfig {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null
    if (!raw) return { ...DEFAULT }
    const v = JSON.parse(raw) as Partial<VoiceConfig>
    return {
      engine: v.engine === 'microsoft' ? 'microsoft' : 'enhed',
      deviceVoice: typeof v.deviceVoice === 'string' ? v.deviceVoice : '',
      msKey: typeof v.msKey === 'string' ? v.msKey.trim() : '',
      msRegion: validRegion(v.msRegion) ? v.msRegion : DEFAULT.msRegion,
      msVoice: MS_VOICES.some((x) => x.id === v.msVoice) ? (v.msVoice as MsVoice) : DEFAULT.msVoice,
    }
  } catch {
    return { ...DEFAULT }
  }
}

/** Kun små bogstaver og tal – området bliver en del af en adresse. */
export function validRegion(r: unknown): r is string {
  return typeof r === 'string' && /^[a-z0-9]{3,30}$/.test(r)
}

export function voiceConfig(): VoiceConfig {
  return cfg
}

export function setVoiceConfig(patch: Partial<VoiceConfig>): void {
  const next = { ...cfg, ...patch }
  if (!validRegion(next.msRegion)) next.msRegion = DEFAULT.msRegion
  next.msKey = next.msKey.trim()
  cfg = next
  try {
    localStorage.setItem(KEY, JSON.stringify(cfg))
  } catch {
    /* privat tilstand – gælder så kun indtil siden lukkes */
  }
  for (const l of listeners) l()
}

export function onVoiceConfig(l: () => void): () => void {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Er Microsoft-stemmen slået til og udfyldt? */
export function microsoftOn(c: VoiceConfig = cfg): boolean {
  return c.engine === 'microsoft' && c.msKey.length >= 16
}
