import { describe, expect, it } from 'vitest'
import { talTilOrd, tiereOgEnere, decimalTilOrd, broekTilOrd } from '../../src/core/talord'
import { q } from '../../src/core/q'

const FACIT: string[] = [
  'nul', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte', 'ni',
  'ti', 'elleve', 'tolv', 'tretten', 'fjorten', 'femten', 'seksten', 'sytten', 'atten', 'nitten',
]
const TIERE = ['', '', 'tyve', 'tredive', 'fyrre', 'halvtreds', 'tres', 'halvfjerds', 'firs', 'halvfems']
const ENER = ['', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte', 'ni']

describe('talTilOrd 0–100', () => {
  it('0–19', () => {
    for (let i = 0; i < 20; i++) expect(talTilOrd(i)).toBe(FACIT[i])
  })
  it('runde tiere – inkl. vigesimale', () => {
    expect(talTilOrd(20)).toBe('tyve')
    expect(talTilOrd(30)).toBe('tredive')
    expect(talTilOrd(40)).toBe('fyrre')
    expect(talTilOrd(50)).toBe('halvtreds')
    expect(talTilOrd(60)).toBe('tres')
    expect(talTilOrd(70)).toBe('halvfjerds')
    expect(talTilOrd(80)).toBe('firs')
    expect(talTilOrd(90)).toBe('halvfems')
    expect(talTilOrd(100)).toBe('hundrede')
  })
  it('alle tal 20–99 har formen <ener>og<tier>', () => {
    for (let n = 20; n < 100; n++) {
      const t = Math.floor(n / 10)
      const e = n % 10
      expect(talTilOrd(n)).toBe(e === 0 ? TIERE[t] : `${ENER[e]}og${TIERE[t]}`)
    }
  })
  it('kendte eksempler', () => {
    expect(talTilOrd(72)).toBe('tooghalvfjerds')
    expect(talTilOrd(27)).toBe('syvogtyve')
    expect(talTilOrd(21)).toBe('enogtyve')
    expect(talTilOrd(55)).toBe('femoghalvtreds')
    expect(talTilOrd(66)).toBe('seksogtres')
    expect(talTilOrd(88)).toBe('otteogfirs')
    expect(talTilOrd(99)).toBe('nioghalvfems')
    expect(talTilOrd(41)).toBe('enogfyrre')
  })
  it('afviser ugyldige tal', () => {
    expect(() => talTilOrd(-1)).toThrow()
    expect(() => talTilOrd(1.5)).toThrow()
  })
})

describe('andre talord', () => {
  it('tiere og enere', () => {
    expect(tiereOgEnere(72)).toBe('syv tiere og to enere')
    expect(tiereOgEnere(11)).toBe('en tier og en ener')
    expect(tiereOgEnere(30)).toBe('tre tiere og nul enere')
  })
  it('decimaltal læses ciffer for ciffer', () => {
    expect(decimalTilOrd(q(1, 4))).toBe('nul komma to fem')
    expect(decimalTilOrd(q(1, 2))).toBe('nul komma fem')
    expect(decimalTilOrd(q(207, 100))).toBe('to komma nul syv')
    expect(decimalTilOrd(q(3))).toBe('tre')
  })
  it('brøker', () => {
    expect(broekTilOrd(1, 2)).toBe('en halv')
    expect(broekTilOrd(3, 4)).toBe('tre fjerdedele')
    expect(broekTilOrd(1, 3)).toBe('en tredjedel')
  })
})
