import { describe, expect, it } from 'vitest'
import { cleanForSpeech, voiceScore } from '../../src/speech/speech'
import { buildSsml, endpoint, rateToPercent } from '../../src/speech/microsoft'
import { validRegion } from '../../src/speech/voiceConfig'

describe('oplæsning', () => {
  it('brøker læses som ord, ikke som datoer', () => {
    expect(cleanForSpeech('Er 3/4 mere eller mindre end 1/2?')).toBe('Er tre fjerdedele mere eller mindre end en halv?')
    expect(cleanForSpeech('1/10 + ? = 1')).toBe('en tiendedel + ? er lig med 1')
    expect(cleanForSpeech('12 > 7')).toBe('12 større end 7')
    // decimaltal og kroner røres ikke
    expect(cleanForSpeech('0,5 kr.')).toBe('0,5 kr.')
  })
  it('naturlige stemmer foretrækkes frem for små standardstemmer', () => {
    const v = [
      { name: 'Sara', localService: true },
      { name: 'Microsoft Helle - Danish (Denmark)', localService: true },
      { name: 'Microsoft Christel Online (Natural) - Danish (Denmark)', localService: false },
      { name: 'Sara (Forbedret)', localService: true },
    ]
    const best = [...v].sort((a, b) => voiceScore(b) - voiceScore(a))
    expect(best[0]!.name).toContain('Christel Online')
    expect(best[1]!.name).toBe('Sara (Forbedret)')
  })
})

describe('Microsoft-stemmen', () => {
  it('SSML med dansk stemme, tempo og escaping', () => {
    const x = buildSsml('Tom & Jerry <3', 'da-DK-ChristelNeural', 0.9)
    expect(x).toContain("xml:lang='da-DK'")
    expect(x).toContain("name='da-DK-ChristelNeural'")
    expect(x).toContain("rate='-10%'")
    expect(x).toContain('Tom &amp; Jerry &lt;3')
    expect(rateToPercent(1)).toBe('+0%')
    expect(rateToPercent(1.2)).toBe('+20%')
    expect(rateToPercent(0.6)).toBe('-40%')
  })
  it('området kan ikke bruges til at ændre adressen', () => {
    expect(validRegion('northeurope')).toBe(true)
    expect(validRegion('evil.com/x')).toBe(false)
    expect(validRegion('North Europe')).toBe(false)
    expect(endpoint('northeurope')).toBe('https://northeurope.tts.speech.microsoft.com/cognitiveservices/v1')
  })
})
