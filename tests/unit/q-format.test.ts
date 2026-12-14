import { describe, expect, it } from 'vitest'
import { q, add, sub, mul, div, cmp, eq, dec, roundTo, truncTo, decimalPlaces, toUnits, mid } from '../../src/core/q'
import { formatQ, formatInt, formatKr, formatMixed, parseNumber, formatFraction } from '../../src/core/format'

describe('rationale tal', () => {
  it('0,1 + 0,2 = 0,3 præcist', () => {
    expect(eq(add(dec(1, 1), dec(2, 1)), dec(3, 1))).toBe(true)
  })
  it('normaliserer', () => {
    expect(q(2, 4)).toEqual({ n: 1, d: 2 })
    expect(q(3, -6)).toEqual({ n: -1, d: 2 })
    expect(q(0, 5)).toEqual({ n: 0, d: 1 })
  })
  it('regning', () => {
    expect(sub(q(3, 4), q(1, 4))).toEqual(q(1, 2))
    expect(mul(q(2, 3), q(12))).toEqual(q(8))
    expect(div(q(1), q(4))).toEqual(dec(25, 2))
    expect(mid(dec(3, 1), dec(4, 1))).toEqual(dec(35, 2))
  })
  it('sammenligning', () => {
    expect(cmp(dec(5, 1), dec(25, 2))).toBe(1)
    expect(cmp(dec(4, 1), dec(45, 2))).toBe(-1)
    expect(cmp(q(1, 2), dec(50, 2))).toBe(0)
  })
  it('decimaler og afrunding', () => {
    expect(decimalPlaces(q(1, 3))).toBeNull()
    expect(decimalPlaces(q(1, 8))).toBe(3)
    expect(toUnits(dec(125, 2), 3)).toBe(1250)
    expect(roundTo(dec(267, 2), 1)).toEqual(dec(27, 1))
    expect(roundTo(dec(245, 2), 1)).toEqual(dec(25, 1))
    expect(truncTo(dec(267, 2), 1)).toEqual(dec(26, 1))
    expect(roundTo(dec(-245, 2), 1)).toEqual(dec(-25, 1))
  })
  it('kaster ved nævner 0 og floats', () => {
    expect(() => q(1, 0)).toThrow()
    expect(() => q(0.5)).toThrow()
  })
})

describe('dansk formatering', () => {
  it('decimaltal med komma', () => {
    expect(formatQ(dec(5, 1))).toBe('0,5')
    expect(formatQ(dec(5, 1), { minDecimals: 2 })).toBe('0,50')
    expect(formatQ(dec(207, 2))).toBe('2,07')
    expect(formatQ(q(3))).toBe('3')
    expect(formatQ(q(-1, 4))).toBe('−0,25')
    expect(formatQ(q(1, 3))).toBe('1/3')
  })
  it('tusindtal med punktum', () => {
    expect(formatInt(1250)).toBe('1.250')
    expect(formatInt(1000000)).toBe('1.000.000')
    expect(formatInt(999)).toBe('999')
    expect(formatQ(dec(125050, 2))).toBe('1.250,5')
  })
  it('kroner og blandede tal', () => {
    expect(formatKr(1250)).toBe('12,50 kr.')
    expect(formatKr(5)).toBe('0,05 kr.')
    expect(formatMixed(q(7, 4))).toBe('1 3/4')
    expect(formatMixed(q(3, 4))).toBe('3/4')
    expect(formatMixed(q(2))).toBe('2')
    expect(formatFraction(q(6, 8))).toBe('3/4')
  })
  it('input accepterer 0,5 / 0.5 / ,5', () => {
    for (const s of ['0,5', '0.5', ',5', '.5', ' 0,50 ', '0,500']) expect(parseNumber(s)).toEqual(dec(5, 1))
    expect(parseNumber('3')).toEqual(q(3))
    expect(parseNumber('-2,5')).toEqual(dec(-25, 1))
    expect(parseNumber('−2,5')).toEqual(dec(-25, 1))
    expect(parseNumber('12,07')).toEqual(dec(1207, 2))
  })
  it('input afviser vrøvl', () => {
    for (const s of ['', ',', 'abc', '1,2,3', '1/2', '--1']) expect(parseNumber(s)).toBeNull()
  })
})
