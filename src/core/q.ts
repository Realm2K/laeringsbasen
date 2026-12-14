/**
 * Rationale tal med heltal. Alle decimaltal og brøker i appen er Q.
 * Ingen floats: 0,1 + 0,2 = 0,3 præcist.
 */
export interface Q {
  readonly n: number
  readonly d: number
}

function gcd(a: number, b: number): number {
  a = Math.abs(a)
  b = Math.abs(b)
  while (b !== 0) {
    const t = a % b
    a = b
    b = t
  }
  return a
}

function assertInt(x: number, what: string): void {
  if (!Number.isSafeInteger(x)) throw new Error(`Q: ${what} er ikke et sikkert heltal: ${x}`)
}

export function q(n: number, d = 1): Q {
  assertInt(n, 'tæller')
  assertInt(d, 'nævner')
  if (d === 0) throw new Error('Q: nævner 0')
  if (d < 0) {
    n = -n
    d = -d
  }
  const g = gcd(n, d) || 1
  return { n: n / g, d: d / g }
}

/** Decimaltal ud fra heltal og antal decimaler: dec(125, 2) = 1,25 */
export function dec(units: number, places: number): Q {
  return q(units, 10 ** places)
}

export const ZERO = q(0)
export const ONE = q(1)

export const add = (a: Q, b: Q): Q => q(a.n * b.d + b.n * a.d, a.d * b.d)
export const sub = (a: Q, b: Q): Q => q(a.n * b.d - b.n * a.d, a.d * b.d)
export const mul = (a: Q, b: Q): Q => q(a.n * b.n, a.d * b.d)
export const div = (a: Q, b: Q): Q => {
  if (b.n === 0) throw new Error('Q: division med 0')
  return q(a.n * b.d, a.d * b.n)
}
export const neg = (a: Q): Q => q(-a.n, a.d)
export const abs = (a: Q): Q => q(Math.abs(a.n), a.d)

/** -1, 0 eller 1 */
export function cmp(a: Q, b: Q): -1 | 0 | 1 {
  const l = a.n * b.d
  const r = b.n * a.d
  return l < r ? -1 : l > r ? 1 : 0
}
export const eq = (a: Q, b: Q): boolean => a.n === b.n && a.d === b.d
export const lt = (a: Q, b: Q): boolean => cmp(a, b) < 0
export const gt = (a: Q, b: Q): boolean => cmp(a, b) > 0
export const lte = (a: Q, b: Q): boolean => cmp(a, b) <= 0
export const gte = (a: Q, b: Q): boolean => cmp(a, b) >= 0
export const min = (a: Q, b: Q): Q => (lt(a, b) ? a : b)
export const max = (a: Q, b: Q): Q => (gt(a, b) ? a : b)
export const isInt = (a: Q): boolean => a.d === 1
export const floor = (a: Q): number => Math.floor(a.n / a.d) // heltalsdivision af heltal
export const mid = (a: Q, b: Q): Q => div(add(a, b), q(2))

/** Antal decimaler, et tal har brug for (null hvis uendelig decimalbrøk). */
export function decimalPlaces(a: Q): number | null {
  let d = a.d
  let twos = 0
  let fives = 0
  while (d % 2 === 0) {
    d /= 2
    twos++
  }
  while (d % 5 === 0) {
    d /= 5
    fives++
  }
  if (d !== 1) return null
  return Math.max(twos, fives)
}

/** Skaleret heltal: toUnits(1,25; 2) = 125. Kaster hvis ikke præcist. */
export function toUnits(a: Q, places: number): number {
  const scaled = mul(a, q(10 ** places))
  if (scaled.d !== 1) throw new Error(`Q: ${a.n}/${a.d} kan ikke skrives med ${places} decimaler`)
  return scaled.n
}

/** Afrund til et antal decimaler (halvt op, væk fra nul). */
export function roundTo(a: Q, places: number): Q {
  const f = 10 ** places
  const scaled = mul(a, q(f))
  const sign = scaled.n < 0 ? -1 : 1
  const absN = Math.abs(scaled.n)
  const whole = Math.floor(absN / scaled.d)
  const rem = absN - whole * scaled.d
  const r = rem * 2 >= scaled.d ? whole + 1 : whole
  return q(sign * r, f)
}

/** Afkort (truncér) – bruges til at lave AFRUNDING_TRUNKERER-distraktorer. */
export function truncTo(a: Q, places: number): Q {
  const f = 10 ** places
  const scaled = mul(a, q(f))
  const sign = scaled.n < 0 ? -1 : 1
  return q(sign * Math.floor(Math.abs(scaled.n) / scaled.d), f)
}

/** Kun til tegning på skærmen (pixels). Må aldrig bruges i matematik. */
export function toPixelFloat(a: Q): number {
  return a.n / a.d
}

export function key(a: Q): string {
  return `${a.n}/${a.d}`
}
