import { type Attempt, emptySkillState, recordAttempt } from '../engine/progression'
import type { WorldId } from '../generators/types'
import { SKILLS_BY_ID } from '../skills'
import { type AvatarId, type ProfileProgress, type SessionLog, emptyProgress } from './schema'
import { getData, hashPin, newId, update } from './store'

export function setPin(pin: string): void {
  update((d) => ({ ...d, pinHash: hashPin(pin) }))
}

export function checkPin(pin: string): boolean {
  return getData().pinHash === hashPin(pin)
}

export function createProfile(name: string, avatar: AvatarId, world: WorldId): string {
  const id = newId()
  update((d) => ({
    ...d,
    profiles: [...d.profiles, { id, name: name.trim(), avatar, world, createdAt: Date.now() }],
    progress: { ...d.progress, [id]: emptyProgress() },
  }))
  return id
}

export function editProfile(id: string, patch: { name?: string; avatar?: AvatarId; world?: WorldId }): void {
  update((d) => ({
    ...d,
    profiles: d.profiles.map((p) => (p.id === id ? { ...p, ...patch, name: (patch.name ?? p.name).trim() } : p)),
  }))
}

export function deleteProfile(id: string): void {
  update((d) => {
    const progress = { ...d.progress }
    delete progress[id]
    return {
      ...d,
      profiles: d.profiles.filter((p) => p.id !== id),
      progress,
      sessions: d.sessions.filter((s) => s.profileId !== id),
    }
  })
}

function patchProgress(profileId: string, fn: (p: ProfileProgress) => ProfileProgress): void {
  update((d) => ({
    ...d,
    progress: { ...d.progress, [profileId]: fn(d.progress[profileId] ?? emptyProgress()) },
  }))
}

export function logAttempt(profileId: string, skillId: string, a: Attempt): void {
  const maxLevel = SKILLS_BY_ID[skillId]?.maxLevel ?? 3
  patchProgress(profileId, (p) => {
    const prev = p.skills[skillId] ?? emptySkillState()
    const misconceptions = { ...p.misconceptions }
    if (a.mis) {
      const m = misconceptions[a.mis] ?? { count: 0, last: 0 }
      misconceptions[a.mis] = { count: m.count + 1, last: a.t }
    }
    return {
      ...p,
      skills: { ...p.skills, [skillId]: recordAttempt(prev, a, maxLevel) },
      misconceptions,
      lastActive: a.t,
    }
  })
}

/** Registrér misforståelse uden at det tæller som et forsøg (fx 2. forsøg). */
export function logMisconception(profileId: string, id: string): void {
  patchProgress(profileId, (p) => {
    const m = p.misconceptions[id] ?? { count: 0, last: 0 }
    return { ...p, misconceptions: { ...p.misconceptions, [id]: { count: m.count + 1, last: Date.now() } } }
  })
}

export function clearNeedWorked(profileId: string, skillId: string): void {
  patchProgress(profileId, (p) => {
    const s = p.skills[skillId]
    if (!s || !s.needWorked) return p
    return { ...p, skills: { ...p.skills, [skillId]: { ...s, needWorked: false } } }
  })
}

export function finishSession(log: Omit<SessionLog, 'id'>, badges: string[] = []): void {
  update((d) => {
    const p = d.progress[log.profileId] ?? emptyProgress()
    const np: ProfileProgress = {
      ...p,
      timeMs: p.timeMs + Math.max(0, log.end - log.start),
      stars: p.stars + log.stars,
      rounds: p.rounds + 1,
      lastActive: log.end,
      badges: Array.from(new Set([...p.badges, ...badges])),
    }
    return {
      ...d,
      progress: { ...d.progress, [log.profileId]: np },
      sessions: [...d.sessions, { ...log, id: newId() }].slice(-500),
    }
  })
}

export function setFocus(profileId: string, skillId: string | null): void {
  patchProgress(profileId, (p) => ({ ...p, focusSkill: skillId }))
}

export function setUnlocked(profileId: string, skillId: string, on: boolean): void {
  patchProgress(profileId, (p) => ({
    ...p,
    unlocked: on ? Array.from(new Set([...p.unlocked, skillId])) : p.unlocked.filter((s) => s !== skillId),
  }))
}

export function setSkipped(profileId: string, skillId: string, on: boolean): void {
  patchProgress(profileId, (p) => ({
    ...p,
    skipped: on ? Array.from(new Set([...p.skipped, skillId])) : p.skipped.filter((s) => s !== skillId),
  }))
}

export function setLevel(profileId: string, skillId: string, level: number): void {
  patchProgress(profileId, (p) => {
    const s = p.skills[skillId] ?? emptySkillState()
    return { ...p, skills: { ...p.skills, [skillId]: { ...s, level, streak: 0, wrongStreak: 0 } } }
  })
}

export function setTimerChallenge(profileId: string, on: boolean): void {
  patchProgress(profileId, (p) => ({ ...p, timerChallenge: on }))
}

export function setSettings(patch: Partial<ReturnType<typeof getData>['settings']>): void {
  update((d) => ({ ...d, settings: { ...d.settings, ...patch } }))
}

export function resetAll(): void {
  update((d) => ({ ...d, profiles: [], progress: {}, sessions: [] }))
}
