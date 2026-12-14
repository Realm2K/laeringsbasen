import { describe, expect, it } from 'vitest'
import { formatDuration, formatRelative, parentMessage } from '../../src/engine/report'
import { makeSheet, printableActivities } from '../../src/engine/sheets'
import { SKILLS } from '../../src/skills'
import { emptyProgress } from '../../src/storage/schema'

describe('mentor-tekster', () => {
  it('formaterer varighed på dansk', () => {
    expect(formatDuration(20_000)).toBe('under 1 min.')
    expect(formatDuration(5 * 60000)).toBe('5 min.')
    expect(formatDuration(60 * 60000)).toBe('1 t.')
    expect(formatDuration(95 * 60000)).toBe('1 t. 35 min.')
  })
  it('sidst aktiv', () => {
    const now = new Date(2026, 11, 14, 15).getTime()
    expect(formatRelative(null, now)).toBe('Ikke i gang endnu')
    expect(formatRelative(now - 3600000, now)).toBe('I dag')
    expect(formatRelative(new Date(2026, 11, 13, 23).getTime(), now)).toBe('I går')
    expect(formatRelative(new Date(2026, 11, 10, 9).getTime(), now)).toBe('For 4 dage siden')
  })
  it('forældrebesked uden sessioner og med sessioner', () => {
    const now = Date.now()
    const p = { id: 'a', name: 'Ida', avatar: 'kat' as const, world: 'smaa-tal' as const, createdAt: 0 }
    expect(parentMessage(p, emptyProgress(), [], now)).toContain('har ikke øvet')
    const pr = { ...emptyProgress(), misconceptions: { CIFFERVENDING: { count: 3, last: now } } }
    const msg = parentMessage(p, pr, [{ id: 's', profileId: 'a', start: now - 600000, end: now - 300000, kind: 'runde', title: 'Tieren først!', skills: [], correct: 6, total: 8, stars: 2, misconceptions: [] }], now)
    expect(msg).toContain('Ida har øvet 1 gang')
    expect(msg).toContain('6 af 8')
    expect(msg).toContain('Cifrene byttes om')
    expect(msg).not.toMatch(/undefined|NaN/)
  })
})

describe('printark', () => {
  for (const s of SKILLS) {
    it(`${s.id}: ark med 8 forskellige opgaver på alle niveauer`, () => {
      expect(printableActivities(s.id).length).toBeGreaterThan(0)
      for (let level = 1; level <= s.maxLevel; level++) {
        const tasks = makeSheet(s.id, 'blandet', level, 8, 42)
        expect(tasks.length).toBe(8)
        const keys = new Set(tasks.map((t) => t.prompt + JSON.stringify(t.response)))
        expect(keys.size).toBe(8)
      }
    })
  }
})
