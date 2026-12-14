import { type Q, q, decimalPlaces, toUnits, floor, sub, mul } from './q'

export const MINUS = '−'

/** Heltal med punktum som tusindtalsseparator: 1250 → "1.250" */
export function formatInt(n: number): string {
  if (!Number.isSafeInteger(n)) throw new Error(`formatInt: ikke et heltal: ${n}`)
  const sign = n < 0 ? MINUS : ''
  const s = String(Math.abs(n))
  let out = ''
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 === 0) out += '.'
    out += s[i]
  }
  return sign + out
}

export interface DecFormat {
  /** mindst så mange decimaler (fyld nuller på): 0,5 med min 2 → "0,50" */
  minDecimals?: number
}

/**
 * Den ENE centrale formateringsfunktion for tal i dansk notation.
 * Komma som decimaltegn, punktum som tusindtalsseparator.
 * Ikke-endelige decimalbrøker (fx 1/3) formateres som brøk.
 */
export function formatQ(a: Q, opts: DecFormat = {}): string {
  const places = decimalPlaces(a)
  if (places === null) return formatFraction(a)
  const p = Math.max(places, opts.minDecimals ?? 0)
  const units = toUnits(a, p)
  const sign = units < 0 ? MINUS : ''
  const absUnits = Math.abs(units)
  const f = 10 ** p
  const whole = Math.floor(absUnits / f)
  const frac = absUnits - whole * f
  const wholeStr = formatInt(whole)
  if (p === 0) return sign + wholeStr
  return `${sign}${wholeStr},${String(frac).padStart(p, '0')}`
}

/** Brøk som "3/4" (uægte brøk beholdes). */
export function formatFraction(a: Q): string {
  const sign = a.n < 0 ? MINUS : ''
  return `${sign}${Math.abs(a.n)}/${a.d}`
}

/** Blandet tal: 7/4 → "1 3/4" */
export function formatMixed(a: Q): string {
  if (a.n < 0) throw new Error('formatMixed: negative tal understøttes ikke')
  const whole = floor(a)
  const rest = sub(a, q(whole))
  if (rest.n === 0) return String(whole)
  if (whole === 0) return formatFraction(rest)
  return `${whole} ${formatFraction(rest)}`
}

/** Kroner fra øre: 1250 → "12,50 kr." */
export function formatKr(ore: number): string {
  return `${formatQ(q(ore, 100), { minDecimals: 2 })} kr.`
}

/**
 * Tolker brugerinput. Accepterer "0,5", "0.5", ",5", ".5", " 3 ", "−2", "-2".
 * Returnerer null hvis input ikke er et gyldigt tal.
 */
export function parseNumber(input: string): Q | null {
  let s = input.trim().replace(/\s+/g, '').replace(MINUS, '-')
  if (s === '') return null
  let sign = 1
  if (s.startsWith('-')) {
    sign = -1
    s = s.slice(1)
  }
  s = s.replace('.', ',')
  if (!/^\d*(,\d*)?$/.test(s)) return null
  const [w = '', f = ''] = s.split(',')
  if (w === '' && f === '') return null
  if (w.length + f.length > 12) return null
  const whole = w === '' ? 0 : parseInt(w, 10)
  const fracUnits = f === '' ? 0 : parseInt(f, 10)
  const value = q(whole * 10 ** f.length + fracUnits, 10 ** f.length)
  return sign < 0 ? mul(value, q(-1)) : value
}
