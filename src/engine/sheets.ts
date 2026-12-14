/** Opgaveark til print – bygges af de samme generatorer som skærm-opgaverne. */
import { hashSeed } from '../core/rng'
import { ACTIVITIES } from '../generators/registry'
import type { Task } from '../generators/types'
import { SKILLS_BY_ID } from '../skills'

/** Aktiviteter som ikke giver mening på papir (træk-par mv.) springes over. */
const NOT_ON_PAPER = new Set(['l-parring'])

export function printableActivities(skillId: string): string[] {
  const s = SKILLS_BY_ID[skillId]
  return (s?.activities ?? []).map((a) => a.id).filter((id) => !NOT_ON_PAPER.has(id) && ACTIVITIES[id])
}

export function makeSheet(skillId: string, activity: string | 'blandet', level: number, count: number, seed: number): Task[] {
  const acts = activity === 'blandet' ? printableActivities(skillId) : [activity]
  const out: Task[] = []
  const seen = new Set<string>()
  for (let i = 0; out.length < count && i < count * 8; i++) {
    const act = acts[i % acts.length]!
    const def = ACTIVITIES[act]
    if (!def) continue
    try {
      const t = def.generator({ seed: hashSeed('print', seed, i), level, skill: skillId })
      const k = t.prompt + JSON.stringify(t.response)
      if (seen.has(k)) continue
      seen.add(k)
      out.push(t)
    } catch {
      /* spring over */
    }
  }
  return out
}

