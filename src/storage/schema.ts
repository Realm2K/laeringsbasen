import type { WorldId } from '../generators/types'
import type { SkillState } from '../engine/progression'

export const SCHEMA_VERSION = 2

export type AvatarId = 'raev' | 'ugle' | 'kat' | 'pindsvin' | 'hval' | 'robot' | 'raket' | 'drage'

export interface Profile {
  id: string
  name: string
  avatar: AvatarId
  world: WorldId
  createdAt: number
}

export interface ProfileProgress {
  skills: Record<string, SkillState>
  misconceptions: Record<string, { count: number; last: number }>
  timeMs: number
  lastActive: number | null
  focusSkill: string | null
  unlocked: string[]
  skipped: string[]
  stars: number
  badges: string[]
  rounds: number
  /** Frederiks valgfrie tidsudfordring */
  timerChallenge: boolean
}

export interface SessionLog {
  id: string
  profileId: string
  start: number
  end: number
  kind: 'runde' | 'spil'
  title: string
  skills: string[]
  correct: number
  total: number
  stars: number
  misconceptions: string[]
}

export interface Settings {
  sound: boolean
  speechRate: number
  /** auto-oplæsning i Leonoras verden */
  autoRead: boolean
}

export interface AppData {
  version: typeof SCHEMA_VERSION
  pinHash: string | null
  profiles: Profile[]
  progress: Record<string, ProfileProgress>
  sessions: SessionLog[]
  settings: Settings
}

export function emptyProgress(): ProfileProgress {
  return {
    skills: {},
    misconceptions: {},
    timeMs: 0,
    lastActive: null,
    focusSkill: null,
    unlocked: [],
    skipped: [],
    stars: 0,
    badges: [],
    rounds: 0,
    timerChallenge: false,
  }
}

export function defaultSettings(): Settings {
  return { sound: true, speechRate: 9, autoRead: true }
}

export function emptyData(): AppData {
  return { version: SCHEMA_VERSION, pinHash: null, profiles: [], progress: {}, sessions: [], settings: defaultSettings() }
}

type Json = Record<string, unknown>

/**
 * Migreringer: nøgle = fra-version. Hver funktion løfter data én version.
 * v1 → v2: indstillinger fik `speechRate` og `autoRead`; progress fik `timerChallenge`.
 */
const MIGRATIONS: Record<number, (d: Json) => Json> = {
  1: (d) => {
    const settings = { ...defaultSettings(), ...((d.settings as Json | undefined) ?? {}) }
    const progress: Json = {}
    for (const [k, v] of Object.entries((d.progress as Json | undefined) ?? {})) {
      progress[k] = { ...emptyProgress(), ...(v as Json) }
    }
    return { ...d, version: 2, settings, progress }
  },
}

/** Valider og migrér ukendt data. Kaster ved ugyldigt indhold. */
export function migrate(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') throw new Error('Data er ikke et objekt')
  let d = raw as Json
  let v = typeof d.version === 'number' ? d.version : 1
  if (v > SCHEMA_VERSION) throw new Error(`Data er fra en nyere version (${v})`)
  while (v < SCHEMA_VERSION) {
    const m = MIGRATIONS[v]
    if (!m) throw new Error(`Mangler migrering fra version ${v}`)
    d = m(d)
    v = d.version as number
  }
  if (!Array.isArray(d.profiles)) throw new Error('Data mangler profiler')
  const base = emptyData()
  const out: AppData = {
    version: SCHEMA_VERSION,
    pinHash: typeof d.pinHash === 'string' ? d.pinHash : null,
    profiles: (d.profiles as Profile[]).filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string'),
    progress: (d.progress as AppData['progress']) ?? {},
    sessions: Array.isArray(d.sessions) ? (d.sessions as SessionLog[]) : [],
    settings: { ...base.settings, ...((d.settings as Partial<Settings>) ?? {}) },
  }
  for (const p of out.profiles) {
    out.progress[p.id] = { ...emptyProgress(), ...(out.progress[p.id] ?? {}) }
  }
  return out
}
