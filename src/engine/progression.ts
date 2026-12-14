import type { MisconceptionId } from '../core/misconceptions'
import { createRng, hashSeed } from '../core/rng'
import type { Skill } from '../skills/types'

export interface Attempt {
  /** tidspunkt (ms) */
  t: number
  /** lokal dato YYYY-MM-DD */
  day: string
  /** rigtigt i første forsøg */
  ok: boolean
  /** brugte hint */
  hinted: boolean
  mis?: MisconceptionId
  act: string
}

export interface SkillState {
  attempts: Attempt[]
  level: number
  streak: number
  wrongStreak: number
  /** næste opgave skal starte med et gennemregnet eksempel */
  needWorked: boolean
}

export const MASTERY_WINDOW = 10
export const MASTERY_NEEDED = 8
export const MASTERY_DAYS = 2
export const ONTRACK_WINDOW = 8
export const ONTRACK_NEEDED = 6
export const LEVEL_UP_STREAK = 4
export const LEVEL_DOWN_WRONG = 2
const KEEP_ATTEMPTS = 40

export function dayKey(t: number): string {
  const d = new Date(t)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function emptySkillState(): SkillState {
  return { attempts: [], level: 1, streak: 0, wrongStreak: 0, needWorked: false }
}

/** Ren funktion: registrér et forsøg og justér niveau adaptivt. */
export function recordAttempt(s: SkillState, a: Attempt, maxLevel: number): SkillState {
  const attempts = [...s.attempts, a].slice(-KEEP_ATTEMPTS)
  let { level, streak, wrongStreak } = s
  let needWorked = false
  if (a.ok) {
    wrongStreak = 0
    streak = a.hinted ? streak : streak + 1
    if (streak >= LEVEL_UP_STREAK && level < maxLevel) {
      level += 1
      streak = 0
    }
  } else {
    streak = 0
    wrongStreak += 1
    if (wrongStreak >= LEVEL_DOWN_WRONG) {
      needWorked = true
      if (level > 1) level -= 1
      wrongStreak = 0
    }
  }
  return { attempts, level, streak, wrongStreak, needWorked }
}

export type MasteryStatus = 'ny' | 'i-gang' | 'paa-vej' | 'mestret'

export interface Mastery {
  /** rigtige (uden hint) blandt de seneste 10 */
  correct: number
  /** antal forsøg i vinduet */
  window: number
  /** 0–100 */
  pct: number
  mastered: boolean
  onTrack: boolean
  status: MasteryStatus
  days: number
}

export function mastery(s: SkillState | undefined): Mastery {
  const atts = s?.attempts ?? []
  const last = atts.slice(-MASTERY_WINDOW)
  const good = last.filter((a) => a.ok && !a.hinted)
  const days = new Set(good.map((a) => a.day)).size
  const mastered = good.length >= MASTERY_NEEDED && days >= MASTERY_DAYS
  const lastT = atts.slice(-ONTRACK_WINDOW)
  const onTrack = mastered || lastT.filter((a) => a.ok).length >= ONTRACK_NEEDED
  // procent: andel rigtige af et fuldt vindue på 10 (så 3/3 ikke ser ud som 100 %)
  let pct = Math.round((good.length / MASTERY_WINDOW) * 100)
  if (!mastered && pct >= 100) pct = 90 // fuld bar kræver også 2 dage
  const status: MasteryStatus = atts.length === 0 ? 'ny' : mastered ? 'mestret' : onTrack ? 'paa-vej' : 'i-gang'
  return { correct: good.length, window: last.length, pct, mastered, onTrack, status, days }
}

export interface UnlockContext {
  skills: Record<string, SkillState>
  unlocked: string[]
  skipped: string[]
}

export function isUnlocked(skill: Skill, ctx: UnlockContext): boolean {
  if (ctx.unlocked.includes(skill.id) || ctx.skipped.includes(skill.id)) return true
  return skill.prerequisites.every((p) => ctx.skipped.includes(p) || mastery(ctx.skills[p]).onTrack)
}

export interface RoundItem {
  skill: string
  activity: string
  review: boolean
}

export interface ComposeParams {
  skills: Skill[]
  target: Skill
  state: UnlockContext
  seed: number
  length: number
  /** andel repetition (0..1) */
  reviewShare?: number
}

/**
 * Sammensæt en runde: mest målfærdigheden, men med repetition af tidligere
 * færdigheder flettet ind (interleaving). Mestrede/længst siden øvede prioriteres.
 */
export function composeRound(p: ComposeParams): RoundItem[] {
  const rng = createRng(hashSeed(p.seed, p.target.id))
  const level = p.state.skills[p.target.id]?.level ?? 1
  const acts = p.target.activities.filter((a) => (a.minLevel ?? 1) <= level).map((a) => a.id)
  const pool = acts.length ? acts : p.target.activities.map((a) => a.id)

  const reviewCandidates = p.skills
    .filter((s) => s.id !== p.target.id && s.world === p.target.world && !s.challenge)
    .filter((s) => (p.state.skills[s.id]?.attempts.length ?? 0) > 0 && isUnlocked(s, p.state))
    .sort((a, b) => lastPracticed(p.state.skills[a.id]) - lastPracticed(p.state.skills[b.id]))
  const reviewCount = reviewCandidates.length
    ? Math.min(Math.round(p.length * (p.reviewShare ?? 0.25)), p.length - 3)
    : 0

  const items: RoundItem[] = []
  // målfærdighed: gå rundt i aktiviteterne i blandet rækkefølge, så der er variation
  let bag: string[] = []
  for (let i = 0; i < p.length - reviewCount; i++) {
    if (bag.length === 0) bag = rng.shuffle(pool)
    items.push({ skill: p.target.id, activity: bag.pop() as string, review: false })
  }
  // repetition: de længst siden øvede, spredt ud i runden (aldrig først)
  for (let i = 0; i < reviewCount; i++) {
    const s = reviewCandidates[i % reviewCandidates.length] as Skill
    const st = p.state.skills[s.id]
    const lvl = st?.level ?? 1
    const ra = s.activities.filter((a) => (a.minLevel ?? 1) <= lvl)
    const act = rng.pick(ra.length ? ra : s.activities).id
    const pos = 1 + Math.floor(((i + 1) * (items.length - 1)) / (reviewCount + 1)) + i
    items.splice(Math.min(pos, items.length), 0, { skill: s.id, activity: act, review: true })
  }
  return items
}

function lastPracticed(s: SkillState | undefined): number {
  const a = s?.attempts
  return a && a.length ? (a[a.length - 1] as Attempt).t : 0
}

/** Stjerner for en runde: 1–3, aldrig 0 (ingen "game over"). */
export function starsFor(correct: number, total: number): 1 | 2 | 3 {
  if (total === 0) return 1
  return correct * 5 >= total * 4 ? 3 : correct * 2 >= total ? 2 : 1
}

/** Hyppigste misforståelser, sorteret. */
export function topMisconceptions(
  m: Record<string, { count: number; last: number }>,
  n = 3,
): { id: string; count: number; last: number }[] {
  return Object.entries(m)
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.count - a.count || b.last - a.last)
    .slice(0, n)
}
