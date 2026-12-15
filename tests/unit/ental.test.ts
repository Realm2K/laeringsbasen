import { describe, expect, it } from 'vitest'
import { ental, ACTIVITIES } from '../../src/generators/registry'
import { SKILLS } from '../../src/skills'

describe('ental i opgavetekster', () => {
  it('retter "1 hundrededele" men ikke 21 eller 0,1', () => {
    expect(ental('Begge er 1 hundrededele af det hele.')).toBe('Begge er 1 hundrededel af det hele.')
    expect(ental('21 hundrededele og 0,1 tiendedele')).toBe('21 hundrededele og 0,1 tiendedele')
    expect(ental('1 tiere og 1 enere')).toBe('1 tier og 1 ener')
  })
  it('ingen opgave siger "1 hundrededele" o.l.', () => {
    for (const skill of SKILLS) {
      for (const act of skill.activities) {
        const a = ACTIVITIES[act.id]
        if (!a) continue
        for (let level = act.minLevel ?? 1; level <= skill.maxLevel; level++) {
          for (let seed = 1; seed <= 20; seed++) {
            const t = a.generator({ seed, level, skill: skill.id })
            expect(JSON.stringify(t)).not.toMatch(/[^\d,]1 (hundrededele|tiendedele|tusindedele|felter|tiere|enere)\b/)
          }
        }
      }
    }
  })
})
