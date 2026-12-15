import { describe, expect, it } from 'vitest'
import { ACTIVITIES } from '../../src/generators/registry'
import { SKILLS } from '../../src/skills'
import { MISCONCEPTION_IDS } from '../../src/core/misconceptions'
import { add, cmp, eq, sub, abs, lte, gte, q, type Q } from '../../src/core/q'
import { parseNumber } from '../../src/core/format'
import type { Task } from '../../src/generators/types'

const RUNS = 1000
const misSet = new Set<string>(MISCONCEPTION_IDS)

/** Alle (skill, aktivitet, niveau)-kombinationer der faktisk bruges */
const combos = SKILLS.flatMap((s) =>
  s.activities.flatMap((a) => Array.from({ length: s.maxLevel }, (_, i) => ({ skill: s.id, activity: a.id, level: i + 1 }))),
)

function checkTask(t: Task, ctx: string): void {
  expect(t.prompt.length, ctx).toBeGreaterThan(0)
  expect(t.explanation.length, ctx).toBeGreaterThan(0)
  expect(t.hints.nudge.length, ctx).toBeGreaterThan(0)
  expect(t.hints.worked.steps.length, ctx).toBeGreaterThan(0)
  // ingen "NaN", "undefined" eller punktum som decimaltegn i tekst
  const text = JSON.stringify([t.prompt, t.speak, t.explanation, t.hints])
  expect(text, ctx).not.toMatch(/NaN|undefined|Infinity/)
  expect(t.prompt, ctx).not.toMatch(/\d\.\d{1,2}(?!\d)/)
  const r = t.response
  switch (r.kind) {
    case 'choice': {
      const correct = r.choices.filter((c) => c.correct)
      expect(correct.length, `${ctx}: præcis ét korrekt svar`).toBe(1)
      expect(r.choices.length, ctx).toBeGreaterThanOrEqual(2)
      const keys = r.choices.map((c) => (c.label !== '' ? c.label : JSON.stringify(c.visual)))
      expect(new Set(keys).size, `${ctx}: dubletter ${keys.join(' | ')}`).toBe(keys.length)
      for (const c of r.choices) {
        if (!c.correct) {
          expect(c.misconception, `${ctx}: distraktor uden tag: ${c.label}`).toBeDefined()
          expect(misSet.has(c.misconception as string), ctx).toBe(true)
        }
        expect(c.label, ctx).not.toMatch(/NaN|undefined|-\d/)
      }
      break
    }
    case 'order': {
      const vals = r.items.map((i) => i.value)
      for (let i = 0; i < vals.length; i++) for (let j = i + 1; j < vals.length; j++) expect(eq(vals[i]!, vals[j]!), `${ctx}: ens værdier i rækkefølge`).toBe(false)
      for (const m of r.misorders ?? []) expect(misSet.has(m.misconception), ctx).toBe(true)
      break
    }
    case 'numberline':
      expect(gte(r.target, r.min) && lte(r.target, r.max), `${ctx}: mål uden for linjen`).toBe(true)
      expect(lte(r.tolerance, r.closeTolerance), ctx).toBe(true)
      break
    case 'input':
      for (const m of r.misconceptions) {
        expect(eq(m.value, r.answer), `${ctx}: fejlsvar = korrekt svar`).toBe(false)
        expect(misSet.has(m.misconception), ctx).toBe(true)
      }
      break
    case 'shade':
      expect(r.target, ctx).toBeGreaterThanOrEqual(0)
      expect(r.target, ctx).toBeLessThanOrEqual(r.grid === 'grid100' ? 100 : 10)
      for (const m of r.misconceptions ?? []) expect(m.value, ctx).not.toBe(r.target)
      break
    case 'build':
      for (const m of r.misconceptions ?? []) expect(eq(m.value, r.target), ctx).toBe(false)
      break
    case 'pairing':
      expect(r.a, ctx).not.toBe(r.b)
      break
  }
}

describe('opgavegeneratorer – invarianter', () => {
  it('alle aktiviteter i skill-grafen findes', () => {
    for (const c of combos) expect(ACTIVITIES[c.activity], c.activity).toBeDefined()
  })
  it('mindst 25 aktivitetstyper', () => {
    expect(Object.keys(ACTIVITIES).length).toBeGreaterThanOrEqual(25)
  })

  for (const c of combos) {
    it(`${c.activity} @ ${c.skill} niveau ${c.level} (${RUNS} seeds)`, () => {
      const gen = ACTIVITIES[c.activity]!.generator
      for (let seed = 1; seed <= RUNS; seed++) {
        const t = gen({ seed: seed * 7919, level: c.level, skill: c.skill })
        checkTask(t, `${c.activity}/${c.skill}/L${c.level}/seed ${seed * 7919}`)
        expect(t.level).toBe(c.level)
      }
    })
  }

  it('reproducerbare: samme seed → samme opgave', () => {
    for (const c of combos) {
      const gen = ACTIVITIES[c.activity]!.generator
      expect(JSON.stringify(gen({ seed: 123, level: c.level, skill: c.skill }))).toBe(JSON.stringify(gen({ seed: 123, level: c.level, skill: c.skill })))
    }
  })

  it('variation: forskellige seeds giver forskellige opgaver', () => {
    for (const c of combos) {
      const gen = ACTIVITIES[c.activity]!.generator
      const prompts = new Set<string>()
      for (let s = 1; s <= 30; s++) { const t = gen({ seed: s, level: c.level, skill: c.skill }); prompts.add(JSON.stringify([t.prompt, t.visual, t.response])) }
      expect(prompts.size, `${c.activity}/${c.skill}/L${c.level}`).toBeGreaterThan(3)
    }
  })
})

describe('sværhedsgrad følger parametre', () => {
  const pickNums = (t: Task): number[] => (t.response.kind === 'choice' ? t.response.choices.map((c) => Number(c.label)).filter((n) => !Number.isNaN(n)) : [])
  it('Leonora: tal i 0–5-banen er ≤ 5, i 0–10 ≤ 10', () => {
    for (let s = 1; s < 500; s++) {
      const t = ACTIVITIES['l-flest']!.generator({ seed: s, level: 3, skill: 'l1-flest5' })
      if (t.response.kind === 'choice') for (const c of t.response.choices) expect((c.visual as { count: number }).count).toBeLessThanOrEqual(5)
      const t2 = ACTIVITIES['l-tallinje-stoerst']!.generator({ seed: s, level: 1, skill: 'l4-tallinje' })
      for (const n of pickNums(t2)) expect(n).toBeLessThanOrEqual(10)
    }
  })
  it('Leonora: Tieren først-banen bruger tocifrede tal', () => {
    for (let s = 1; s < 500; s++) {
      const t = ACTIVITIES['l-sammenlign-tal']!.generator({ seed: s, level: 2, skill: 'l6-tieren-foerst' })
      for (const n of pickNums(t)) expect(n).toBeGreaterThanOrEqual(10)
    }
  })
  it('Frederik: størst-opgaver har niveau+1 svarmuligheder (max 4)', () => {
    for (let lvl = 1; lvl <= 4; lvl++)
      for (let s = 1; s < 200; s++) {
        const t = ACTIVITIES['d-stoerst']!.generator({ seed: s, level: lvl, skill: 'd4-sammenlign' })
        if (t.response.kind === 'choice') expect(t.response.choices.length).toBe(Math.min(4, lvl + 1))
      }
  })
  it('Frederik: placering på niveau 4 kræver hundrededele-præcision', () => {
    for (let s = 1; s < 200; s++) {
      const t = ACTIVITIES['d-placer']!.generator({ seed: s, level: 4, skill: 'd5-tallinje' })
      if (t.response.kind === 'numberline') expect(cmp(abs(sub(t.response.max, t.response.min)), { n: 1, d: 10 } as Q)).toBe(0)
    }
  })
})

describe('nye opgavetyper giver det rigtige svar', () => {
  const correctLabel = (t: Task): string => (t.response.kind === 'choice' ? t.response.choices.find((c) => c.correct)!.label : '')
  it('l-mellem: det rigtige tal ligger mellem de to tal', () => {
    for (let lvl = 1; lvl <= 3; lvl++)
      for (let s = 1; s < 300; s++) {
        const t = ACTIVITIES['l-mellem']!.generator({ seed: s, level: lvl, skill: 'l4-tallinje' })
        const [a, b] = (t.prompt.match(/\d+/g) ?? []).map(Number) as [number, number]
        const r = Number(correctLabel(t))
        expect(r > a && r < b, t.prompt).toBe(true)
        if (t.response.kind === 'choice') for (const c of t.response.choices.filter((c) => !c.correct)) expect(Number(c.label) > a && Number(c.label) < b, `${t.prompt}: ${c.label}`).toBe(false)
        if (lvl <= 2) expect(t.stimulus?.type, 'talsti vises altid').toBe('track')
      }
  })
  it('l-passer: "Ja" er rigtigt præcis når udsagnet passer', () => {
    for (let lvl = 1; lvl <= 4; lvl++)
      for (let s = 1; s < 300; s++) {
        const t = ACTIVITIES['l-passer']!.generator({ seed: s, level: lvl, skill: 'l7-tegn' })
        const st = t.stimulus as { type: 'statement'; a: number; sign: string; b: number }
        const holds = st.sign === '<' ? st.a < st.b : st.sign === '>' ? st.a > st.b : st.a === st.b
        expect(correctLabel(t), t.prompt).toBe(holds ? 'Ja' : 'Nej')
      }
  })
  it('b-benchmark: rigtig placering i forhold til en halv', () => {
    for (let lvl = 1; lvl <= 3; lvl++)
      for (let s = 1; s < 300; s++) {
        const t = ACTIVITIES['b-benchmark']!.generator({ seed: s, level: lvl, skill: 'b3-sammenlign' })
        const [n, d] = (t.prompt.match(/(\d+)\/(\d+)/) ?? []).slice(1).map(Number) as [number, number]
        const want = 2 * n < d ? 'Mindre' : 2 * n > d ? 'Mere' : 'Lig'
        expect(correctLabel(t).startsWith(want), t.prompt).toBe(true)
      }
  })
  it('b-op-til-hel: brøk + svar = 1', () => {
    for (let lvl = 1; lvl <= 3; lvl++)
      for (let s = 1; s < 300; s++) {
        const t = ACTIVITIES['b-op-til-hel']!.generator({ seed: s, level: lvl, skill: 'b7-plus-minus' })
        const [n, d] = (t.prompt.match(/(\d+)\/(\d+)/) ?? []).slice(1).map(Number) as [number, number]
        const [m, d2] = correctLabel(t).split('/').map(Number) as [number, number]
        expect(eq(add(q(n, d), q(m, d2)), q(1)), t.prompt).toBe(true)
      }
  })
  it('d-op-til-1: tal + svar = 1', () => {
    for (let lvl = 1; lvl <= 4; lvl++)
      for (let s = 1; s < 300; s++) {
        const t = ACTIVITIES['d-op-til-1']!.generator({ seed: s, level: lvl, skill: 'd6-plusminus' })
        const x = parseNumber((t.prompt.match(/(\d+,\d+) \+/) ?? [])[1] ?? '')!
        expect(t.response.kind).toBe('input')
        if (t.response.kind === 'input') expect(eq(add(x, t.response.answer), q(1)), t.prompt).toBe(true)
      }
  })
})
