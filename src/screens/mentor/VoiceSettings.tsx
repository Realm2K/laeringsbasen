/** Mentorens valg af stemme: enhedens egen eller Microsofts neurale danske stemme (Azure, egen nøgle). */
import { useEffect, useState } from 'react'
import { Icon } from '../../components/Icon'
import { useSpeechState } from '../../components/SpeakButton'
import { cachedCount, clearCache, MsSpeechError, synthesize, type MsError } from '../../speech/microsoft'
import { cleanForSpeech, danishVoices, initSpeech, onSpeechChange, speak } from '../../speech/speech'
import { MS_REGIONS, MS_VOICES, onVoiceConfig, setVoiceConfig, voiceConfig, type MsVoice } from '../../speech/voiceConfig'
import { useData } from '../../storage/store'

const SAMPLE = 'Hej! Sådan lyder stemmen. Tooghalvfjerds er større end syvogtyve, og 3/4 er mere end en halv.'

const ERR: Record<MsError, string> = {
  noegle: 'Microsoft afviste nøglen. Tjek, at nøglen og området passer sammen (begge står under “Nøgler og slutpunkt” i Azure).',
  kvote: 'Microsoft siger, at der er brugt for meget lige nu (gratisudgaven tåler ca. 20 nye sætninger i minuttet). Prøv igen om lidt – imens bruges enhedens stemme.',
  net: 'Kunne ikke nå Microsoft. Er enheden på internettet? Imens bruges enhedens stemme.',
  lyd: 'Lyden kunne ikke afspilles på denne enhed. Tryk på siden og prøv igen.',
}

function useVoiceConfig() {
  const [c, setC] = useState(voiceConfig)
  useEffect(() => onVoiceConfig(() => setC(voiceConfig())), [])
  return c
}

export function VoiceSettings() {
  const cfg = useVoiceConfig()
  const rate = useData((d) => d.settings.speechRate) / 10
  const speech = useSpeechState()
  const [devices, setDevices] = useState(() => {
    initSpeech()
    return danishVoices()
  })
  useEffect(() => onSpeechChange(() => setDevices(danishVoices())), [])
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [count, setCount] = useState<number | null>(null)
  const [showKey, setShowKey] = useState(false)
  const ms = cfg.engine === 'microsoft'

  useEffect(() => {
    if (!ms) return
    let live = true
    void cachedCount().then((n) => live && setCount(n))
    return () => {
      live = false
    }
  }, [ms, status])

  const test = async (): Promise<void> => {
    setStatus(null)
    if (!ms) {
      speak(SAMPLE)
      return
    }
    if (cfg.msKey.length < 16) {
      setStatus({ ok: false, text: 'Indsæt nøglen fra Azure først.' })
      return
    }
    setBusy(true)
    try {
      await synthesize(cleanForSpeech(SAMPLE), rate)
      setStatus({ ok: true, text: 'Microsoft-stemmen virker. Den bruges nu overalt på denne enhed.' })
      speak(SAMPLE)
    } catch (e) {
      setStatus({ ok: false, text: ERR[e instanceof MsSpeechError ? e.kind : 'net'] })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="voice-settings">
      <fieldset className="engine-pick">
        <legend>Stemme</legend>
        <label className={`engine-card${!ms ? ' on' : ''}`}>
          <input type="radio" name="engine" checked={!ms} onChange={() => { setVoiceConfig({ engine: 'enhed' }); setStatus(null) }} />
          <span>
            <strong>Enhedens egen stemme</strong>
            <span className="muted small">Gratis. Intet sendes ud af enheden. Kvaliteten afhænger af enheden.</span>
          </span>
        </label>
        <label className={`engine-card${ms ? ' on' : ''}`}>
          <input type="radio" name="engine" checked={ms} onChange={() => { setVoiceConfig({ engine: 'microsoft' }); setStatus(null) }} />
          <span>
            <strong>Microsofts stemme (Azure)</strong>
            <span className="muted small">Naturlig dansk stemme, ens på alle enheder. Kræver din egen gratis nøgle fra Microsoft Azure.</span>
          </span>
        </label>
      </fieldset>

      {!ms && (
        <div className="field">
          <label htmlFor="dev-voice">Stemme på denne enhed</label>
          <select id="dev-voice" className="input" value={cfg.deviceVoice} onChange={(e) => setVoiceConfig({ deviceVoice: e.target.value })} disabled={devices.length === 0}>
            <option value="">Automatisk (den bedste danske stemme)</option>
            {devices.map((v) => (
              <option key={v.voiceURI || v.name} value={v.name}>
                {v.name}
              </option>
            ))}
          </select>
          {devices.length === 0 && <p className="muted small">Der er ingen dansk stemme på denne enhed.</p>}
        </div>
      )}

      {ms && (
        <div className="ms-fields">
          <div className="field">
            <label htmlFor="ms-key">Nøgle (Key 1)</label>
            <div className="key-row">
              <input
                id="ms-key"
                className="input"
                type={showKey ? 'text' : 'password'}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                value={cfg.msKey}
                onChange={(e) => { setVoiceConfig({ msKey: e.target.value }); setStatus(null) }}
                placeholder="Indsæt nøglen fra Azure"
              />
              <button type="button" className="btn btn-ghost" onClick={() => setShowKey((v) => !v)} aria-pressed={showKey}>
                <Icon name="eye" /> {showKey ? 'Skjul' : 'Vis'}
              </button>
            </div>
          </div>
          <div className="ms-row">
            <div className="field">
              <label htmlFor="ms-region">Område</label>
              <select id="ms-region" className="input" value={cfg.msRegion} onChange={(e) => { setVoiceConfig({ msRegion: e.target.value }); setStatus(null) }}>
                {MS_REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="ms-voice">Microsoft-stemme</label>
              <select id="ms-voice" className="input" value={cfg.msVoice} onChange={(e) => setVoiceConfig({ msVoice: e.target.value as MsVoice })}>
                {MS_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>
          </div>
          <details className="ms-guide">
            <summary>Sådan får du en nøgle (ca. 5 minutter)</summary>
            <ol>
              <li>Gå til <strong>portal.azure.com</strong> og log ind. Har du ingen konto, så opret en gratis Azure-konto (Microsoft beder om et betalingskort som bekræftelse, men gratisudgaven koster ikke noget).</li>
              <li>Vælg <strong>Opret en ressource</strong> og søg efter <strong>Speech</strong> (Azure AI Speech). Vælg prisniveauet <strong>Free F0</strong> – det giver 0,5 mio. tegn om måneden gratis – og et område i Europa, fx <strong>North Europe</strong>.</li>
              <li>Åbn ressourcen og gå til <strong>Nøgler og slutpunkt</strong> (Keys and Endpoint). Kopiér <strong>Nøgle 1</strong> og se, hvilket <strong>område</strong> der står.</li>
              <li>Indsæt nøglen her, vælg samme område, og tryk <strong>Prøv stemmen</strong>. Gør det på hver enhed, børnene bruger.</li>
            </ol>
          </details>
          <p className="muted small ms-privacy">
            <Icon name="info" size={16} /> Kun teksten, der skal læses op (fx “Hvilket tal er størst?”), sendes til Microsoft. Børnenes navne, svar og resultater sendes ikke. Nøglen gemmes kun på denne enhed og kommer ikke med i sikkerhedskopien. Hver sætning hentes kun én gang og gemmes derefter på enheden{count !== null ? ` (${count} gemt nu)` : ''}.
          </p>
        </div>
      )}

      <div className="btn-row">
        <button type="button" className="btn btn-soft" onClick={() => void test()} disabled={busy || (!ms && speech !== 'ok')}>
          <Icon name="speaker" /> {busy ? 'Henter …' : 'Prøv stemmen'}
        </button>
        {ms && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              void clearCache().then(() => setCount(0))
            }}
            disabled={!count}
          >
            <Icon name="trash" /> Slet gemte lydfiler
          </button>
        )}
      </div>
      {status && (
        <p className={`banner ${status.ok ? 'banner-ok' : 'banner-warn'}`} role="status">
          {status.text}
        </p>
      )}
      {!ms && speech !== 'ok' && <p className="muted small">Der er ingen dansk stemme på denne enhed. Vælg Microsofts stemme, eller se guiden for, hvordan du tilføjer en dansk stemme.</p>}
    </div>
  )
}
