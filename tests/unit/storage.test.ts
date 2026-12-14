import { describe, expect, it } from 'vitest'
import { migrate, SCHEMA_VERSION, emptyData } from '../../src/storage/schema'
import { MISCONCEPTION_IDS } from '../../src/core/misconceptions'
import { readFileSync } from 'node:fs'

describe('skema og migrering', () => {
  it('tom data er gyldig', () => {
    expect(migrate(JSON.parse(JSON.stringify(emptyData())))).toEqual(emptyData())
  })
  it('migrerer v1 → nuværende', () => {
    const v1 = {
      version: 1,
      pinHash: 'p123',
      profiles: [{ id: 'a', name: 'Test', avatar: 'raev', world: 'smaa-tal', createdAt: 1 }],
      progress: { a: { skills: {}, misconceptions: {}, timeMs: 5, lastActive: null, focusSkill: null, unlocked: [], skipped: [], stars: 3, badges: [], rounds: 1 } },
      sessions: [],
      settings: { sound: false },
    }
    const d = migrate(v1)
    expect(d.version).toBe(SCHEMA_VERSION)
    expect(d.settings.sound).toBe(false)
    expect(d.settings.autoRead).toBe(true)
    expect(d.progress.a!.timerChallenge).toBe(false)
    expect(d.progress.a!.stars).toBe(3)
  })
  it('afviser data fra fremtiden og vrøvl', () => {
    expect(() => migrate({ version: 999, profiles: [] })).toThrow()
    expect(() => migrate('hej')).toThrow()
    expect(() => migrate({ version: 2 })).toThrow()
  })
  it('opretter manglende progress for profiler', () => {
    const d = migrate({ version: 2, profiles: [{ id: 'x', name: 'X', avatar: 'kat', world: 'brok-decimal', createdAt: 0 }] })
    expect(d.progress.x).toBeDefined()
  })
})

describe('misforståelseskatalog', () => {
  it('alle ID\'er er beskrevet i docs/misforstaaelser.md', () => {
    const md = readFileSync('docs/misforstaaelser.md', 'utf8')
    for (const id of MISCONCEPTION_IDS) expect(md, id).toContain(`| ${id} |`)
  })
})
