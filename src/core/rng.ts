/**
 * Seeded pseudo-tilfældighed (mulberry32). Alle generatorer er rene funktioner
 * af (seed, niveau), så et opgaveark kan genskabes præcist.
 */
export interface Rng {
  /** heltal i [min, max] (begge inkl.) */
  int(min: number, max: number): number
  /** vælg et element */
  pick<T>(arr: readonly T[]): T
  /** ny blandet kopi */
  shuffle<T>(arr: readonly T[]): T[]
  /** sandt med sandsynlighed p (0..1) – p er en tilfældighed, ikke matematik */
  chance(p: number): boolean
  /** næste rå værdi 0 <= x < 2^32 */
  next(): number
  /** afledt generator (uafhængig strøm) */
  fork(salt: number): Rng
}

export function hashSeed(...parts: (string | number)[]): number {
  let h = 2166136261 >>> 0
  for (const p of parts) {
    const s = String(p)
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i)
      h = Math.imul(h, 16777619) >>> 0
    }
    h ^= 0x9e3779b9
    h = Math.imul(h, 16777619) >>> 0
  }
  return h >>> 0
}

export function createRng(seed: number): Rng {
  let a = seed >>> 0
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return (t ^ (t >>> 14)) >>> 0
  }
  const int = (min: number, max: number): number => {
    if (max < min) throw new Error(`rng.int: max < min (${min}, ${max})`)
    const span = max - min + 1
    return min + (next() % span)
  }
  const rng: Rng = {
    next,
    int,
    pick: <T>(arr: readonly T[]): T => {
      if (arr.length === 0) throw new Error('rng.pick: tom liste')
      return arr[int(0, arr.length - 1)] as T
    },
    shuffle: <T>(arr: readonly T[]): T[] => {
      const out = arr.slice()
      for (let i = out.length - 1; i > 0; i--) {
        const j = int(0, i)
        const tmp = out[i] as T
        out[i] = out[j] as T
        out[j] = tmp
      }
      return out
    },
    chance: (p: number): boolean => next() / 4294967296 < p,
    fork: (salt: number) => createRng(hashSeed(a, salt)),
  }
  return rng
}
