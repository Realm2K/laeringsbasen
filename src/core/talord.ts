import { type Q, decimalPlaces, toUnits } from './q'

const EN = ['nul', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte', 'ni', 'ti', 'elleve', 'tolv', 'tretten', 'fjorten', 'femten', 'seksten', 'sytten', 'atten', 'nitten'] as const
const TI = ['', '', 'tyve', 'tredive', 'fyrre', 'halvtreds', 'tres', 'halvfjerds', 'firs', 'halvfems'] as const

/** Korrekte danske talord 0–999 (vigesimale tiere: halvtreds, tres, halvfjerds, firs, halvfems). */
export function talTilOrd(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999) throw new Error(`talTilOrd: understøtter 0–999, fik ${n}`)
  if (n < 20) return EN[n] as string
  if (n < 100) {
    const t = Math.floor(n / 10)
    const e = n % 10
    return e === 0 ? (TI[t] as string) : `${EN[e]}og${TI[t]}`
  }
  const h = Math.floor(n / 100)
  const rest = n % 100
  const hs = h === 1 ? 'hundrede' : `${EN[h]} hundrede`
  if (rest === 0) return hs
  return `${hs} og ${talTilOrd(rest)}`
}

/** "syv tiere og to enere" */
export function tiereOgEnere(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 100) throw new Error(`tiereOgEnere: 0–100, fik ${n}`)
  const t = Math.floor(n / 10)
  const e = n % 10
  const tStr = t === 1 ? 'en tier' : `${talTilOrd(t)} tiere`
  const eStr = e === 1 ? 'en ener' : `${talTilOrd(e)} enere`
  return `${tStr} og ${eStr}`
}

/** "én tier" / "tre tiere" – med rigtig ental og flertal. */
export function antalTiere(t: number): string {
  return t === 1 ? 'én tier' : `${talTilOrd(t)} tiere`
}

/** "én blå tierstang" / "tre blå tierstænger". */
export function tierstaenger(t: number): string {
  return t === 1 ? 'én blå tierstang' : `${talTilOrd(t)} blå tierstænger`
}

/** Decimaltal til oplæsning: 0,25 → "nul komma to fem" (ciffer for ciffer, se DECISIONS.md #6). */
export function decimalTilOrd(a: Q): string {
  const places = decimalPlaces(a)
  if (places === null) throw new Error('decimalTilOrd: ikke et endeligt decimaltal')
  const units = toUnits(a, places)
  const neg = units < 0
  const absU = Math.abs(units)
  const f = 10 ** places
  const whole = Math.floor(absU / f)
  const frac = absU - whole * f
  let s = (neg ? 'minus ' : '') + talTilOrd(whole)
  if (places > 0) {
    const digits = String(frac).padStart(places, '0').split('')
    s += ' komma ' + digits.map((c) => talTilOrd(Number(c))).join(' ')
  }
  return s
}

const NAEVNER_ORD: Record<number, [string, string]> = {
  2: ['halv', 'halve'],
  3: ['tredjedel', 'tredjedele'],
  4: ['fjerdedel', 'fjerdedele'],
  5: ['femtedel', 'femtedele'],
  6: ['sjettedel', 'sjettedele'],
  7: ['syvendedel', 'syvendedele'],
  8: ['ottendedel', 'ottendedele'],
  9: ['niendedel', 'niendedele'],
  10: ['tiendedel', 'tiendedele'],
  12: ['tolvtedel', 'tolvtedele'],
  100: ['hundrededel', 'hundrededele'],
  1000: ['tusindedel', 'tusindedele'],
}

/** Brøk til ord: 3/4 → "tre fjerdedele", 1/2 → "en halv" */
export function broekTilOrd(t: number, n: number): string {
  const w = NAEVNER_ORD[n]
  if (!w) return `${talTilOrd(t)} over ${talTilOrd(n)}`
  if (n === 2) return t === 1 ? 'en halv' : `${talTilOrd(t)} halve`
  return t === 1 ? `en ${w[0]}` : `${talTilOrd(t)} ${w[1]}`
}
