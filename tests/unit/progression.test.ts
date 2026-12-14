import { describe, expect, it } from 'vitest'
import { type Attempt, composeRound, emptySkillState, isUnlocked, mastery, recordAttempt, starsFor } from '../../src/engine/progression'
import { SKILLS, SKILLS_BY_ID, skillsFor } from '../../src/skills'

const DAY = 86_400_000
const att = (ok: boolean, t: number, hinted = false): Attempt => ({
  ok, hinted, t, day: new Date(t).toISOString().slice(0, 10), act: 'x',
})

describe('progressionsmotor', () => {
  it('niveau op efter 4 rigtige i træk', () => {
    let s = emptySkillState()
    for (let i = 0; i < 4; i++) s = recordAttempt(s, att(true, i), 3)
    expect(s.level).toBe(2)
    expect(s.streak).toBe(0)
  })
  it('hint-svar tæller ikke i stimen', () => {
    let s = emptySkillState()
    for (let i = 0; i < 6; i++) s = recordAttempt(s, att(true, i, true), 3)
    expect(s.level).toBe(1)
  })
  it('to fejl i træk → niveau ned + gennemregnet eksempel', () => {
    let s = { ...emptySkillState(), level: 3 }
    s = recordAttempt(s, att(false, 1), 3)
    expect(s.needWorked).toBe(false)
    s = recordAttempt(s, att(false, 2), 3)
    expect(s.level).toBe(2)
    expect(s.needWorked).toBe(true)
  })
  it('niveau går ikke under 1 eller over max', () => {
    let s = emptySkillState()
    for (let i = 0; i < 6; i++) s = recordAttempt(s, att(false, i), 3)
    expect(s.level).toBe(1)
    for (let i = 0; i < 40; i++) s = recordAttempt(s, att(true, i), 3)
    expect(s.level).toBe(3)
  })
  it('mestring kræver 8/10 fordelt på 2 dage', () => {
    let s = emptySkillState()
    for (let i = 0; i < 10; i++) s = recordAttempt(s, att(true, 1000 + i), 3)
    expect(mastery(s).mastered).toBe(false) // samme dag
    expect(mastery(s).pct).toBeLessThan(100)
    s = emptySkillState()
    for (let i = 0; i < 5; i++) s = recordAttempt(s, att(true, i), 3)
    for (let i = 0; i < 2; i++) s = recordAttempt(s, att(false, DAY + i), 3)
    for (let i = 0; i < 3; i++) s = recordAttempt(s, att(true, DAY + 10 + i), 3)
    const m = mastery(s)
    expect(m.correct).toBe(8)
    expect(m.mastered).toBe(true)
    expect(m.pct).toBe(80)
  })
  it('7/10 er ikke mestret', () => {
    let s = emptySkillState()
    for (let i = 0; i < 7; i++) s = recordAttempt(s, att(true, i * DAY), 3)
    for (let i = 0; i < 3; i++) s = recordAttempt(s, att(false, 9 * DAY + i), 3)
    expect(mastery(s).mastered).toBe(false)
  })
  it('oplåsning via forudsætninger, mentor-oplåsning og overspring', () => {
    const l2 = SKILLS_BY_ID['l2-flest10']!
    expect(isUnlocked(l2, { skills: {}, unlocked: [], skipped: [] })).toBe(false)
    expect(isUnlocked(l2, { skills: {}, unlocked: ['l2-flest10'], skipped: [] })).toBe(true)
    expect(isUnlocked(l2, { skills: {}, unlocked: [], skipped: ['l1-flest5'] })).toBe(true)
    let s = emptySkillState()
    for (let i = 0; i < 6; i++) s = recordAttempt(s, att(true, i), 3)
    expect(isUnlocked(l2, { skills: { 'l1-flest5': s }, unlocked: [], skipped: [] })).toBe(true)
  })
  it('runder fletter repetition ind og er reproducerbare', () => {
    const skills = skillsFor('smaa-tal')
    let s = emptySkillState()
    for (let i = 0; i < 8; i++) s = recordAttempt(s, att(true, i), 3)
    const state = { skills: { 'l1-flest5': s, 'l2-flest10': s }, unlocked: [], skipped: [] }
    const target = SKILLS_BY_ID['l3-trappe']!
    const r1 = composeRound({ skills, target, state, seed: 42, length: 8 })
    const r2 = composeRound({ skills, target, state, seed: 42, length: 8 })
    expect(r1).toEqual(r2)
    expect(r1).toHaveLength(8)
    expect(r1[0]!.review).toBe(false)
    const reviews = r1.filter((r) => r.review)
    expect(reviews.length).toBe(2)
    expect(reviews.every((r) => r.skill !== 'l3-trappe')).toBe(true)
  })
  it('ingen repetition for et nyt barn', () => {
    const r = composeRound({ skills: SKILLS, target: SKILLS_BY_ID['l1-flest5']!, state: { skills: {}, unlocked: [], skipped: [] }, seed: 1, length: 8 })
    expect(r.every((x) => !x.review && x.skill === 'l1-flest5')).toBe(true)
  })
  it('stjerner er altid mindst 1', () => {
    expect(starsFor(0, 8)).toBe(1)
    expect(starsFor(4, 8)).toBe(2)
    expect(starsFor(7, 8)).toBe(3)
  })
  it('alle forudsætninger findes, og grafen er uden cykler', () => {
    for (const s of SKILLS) for (const p of s.prerequisites) expect(SKILLS_BY_ID[p], `${s.id} → ${p}`).toBeDefined()
    const visiting = new Set<string>()
    const done = new Set<string>()
    const visit = (id: string): void => {
      if (done.has(id)) return
      expect(visiting.has(id), `cykel ved ${id}`).toBe(false)
      visiting.add(id)
      for (const p of SKILLS_BY_ID[id]!.prerequisites) visit(p)
      visiting.delete(id)
      done.add(id)
    }
    for (const s of SKILLS) visit(s.id)
  })
})
