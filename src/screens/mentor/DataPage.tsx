import { useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import { PinPad } from '../../components/PinPad'
import { useSpeechState } from '../../components/SpeakButton'
import { resetAll, setPin, setSettings } from '../../storage/actions'
import { exportJson, importJson, useData } from '../../storage/store'
import { setRate, speak } from '../../speech/speech'
import { setSoundEnabled } from '../../speech/sound'

export function DataPage() {
  const settings = useData((d) => d.settings)
  const counts = useData((d) => d)
  const speech = useSpeechState()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pasted, setPasted] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const [pinStep, setPinStep] = useState<null | 'one' | { first: string }>(null)
  const [pinErr, setPinErr] = useState<string | null>(null)
  const [resetText, setResetText] = useState('')
  const file = useRef<HTMLInputElement>(null)

  const download = (): void => {
    const blob = new Blob([exportJson()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `laeringsbasen-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMsg({ ok: true, text: 'Sikkerhedskopien er gemt som fil.' })
  }
  const doImport = (text: string): void => {
    const err = importJson(text)
    setMsg(err ? { ok: false, text: `Filen kunne ikke læses: ${err}` } : { ok: true, text: 'Data er læst ind.' })
    setPending(null)
    setPasted('')
  }

  return (
    <>
      <h1>Data og indstillinger</h1>
      {msg && (
        <p className={`banner ${msg.ok ? 'banner-ok' : 'banner-warn'}`} role="status">
          {msg.text}
        </p>
      )}
      <section className="card">
        <h2>Lyd og oplæsning</h2>
        <label className="switch-row">
          <input
            type="checkbox"
            checked={settings.sound}
            onChange={(e) => {
              setSettings({ sound: e.target.checked })
              setSoundEnabled(e.target.checked)
            }}
          />
          Små lyde ved svar
        </label>
        <label className="switch-row">
          <input type="checkbox" checked={settings.autoRead} onChange={(e) => setSettings({ autoRead: e.target.checked })} />
          Læs opgaven højt automatisk (Hvem er størst?)
        </label>
        <div className="field">
          <label htmlFor="rate">Taletempo: {settings.speechRate === 10 ? 'normalt' : settings.speechRate < 10 ? 'langsomt' : 'hurtigt'}</label>
          <input
            id="rate"
            type="range"
            min={6}
            max={12}
            value={settings.speechRate}
            onChange={(e) => {
              const v = Number(e.target.value)
              setSettings({ speechRate: v })
              setRate(v / 10)
            }}
          />
        </div>
        <button type="button" className="btn btn-soft" onClick={() => speak('Hej! Sådan lyder stemmen. Tooghalvfjerds er større end syvogtyve.')} disabled={speech !== 'ok'}>
          <Icon name="speaker" /> Prøv stemmen
        </button>
        {speech !== 'ok' && <p className="muted small">Der er ingen dansk stemme på denne enhed. Se guiden for, hvordan du tilføjer en.</p>}
      </section>

      <section className="card">
        <h2>Sikkerhedskopi</h2>
        <p className="muted">
          Alt gemmes kun i denne browser. {counts.profiles.length} profiler og {counts.sessions.length} runder lige nu.
        </p>
        <div className="btn-row">
          <button type="button" className="btn btn-primary" onClick={download}>
            <Icon name="download" /> Gem sikkerhedskopi (JSON)
          </button>
          <button type="button" className="btn btn-soft" onClick={() => file.current?.click()}>
            <Icon name="upload" /> Læs fil ind
          </button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            hidden
            data-testid="import-file"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              setPending(await f.text())
              e.target.value = ''
            }}
          />
        </div>
        <details className="paste">
          <summary>Eller indsæt tekst</summary>
          <textarea className="input" rows={4} value={pasted} onChange={(e) => setPasted(e.target.value)} aria-label="Indsæt sikkerhedskopi" />
          <button type="button" className="btn btn-soft" disabled={!pasted.trim()} onClick={() => setPending(pasted)}>
            Læs tekst ind
          </button>
        </details>
        {pending && (
          <div className="confirm card-inset" role="alertdialog" aria-label="Bekræft indlæsning">
            <p>
              <strong>Erstat alle data på denne enhed</strong> med indholdet af sikkerhedskopien?
            </p>
            <div className="btn-row">
              <button type="button" className="btn btn-primary" onClick={() => doImport(pending)}>
                Ja, læs ind
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setPending(null)}>
                Fortryd
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <h2>PIN</h2>
        {pinStep === null ? (
          <button type="button" className="btn btn-soft" onClick={() => setPinStep('one')}>
            <Icon name="lock" /> Skift PIN
          </button>
        ) : (
          <div className="narrow">
            <PinPad
              key={typeof pinStep === 'string' ? 'a' : 'b'}
              title={pinStep === 'one' ? 'Vælg ny PIN' : 'Skriv den nye PIN igen'}
              error={pinErr}
              onComplete={(p) => {
                if (pinStep === 'one') {
                  setPinStep({ first: p })
                  setPinErr(null)
                } else if (p === pinStep.first) {
                  setPin(p)
                  setPinStep(null)
                  setMsg({ ok: true, text: 'PIN er skiftet.' })
                } else {
                  setPinStep('one')
                  setPinErr('De to PIN-koder var forskellige. Start forfra.')
                }
              }}
            />
            <button type="button" className="btn btn-ghost" onClick={() => setPinStep(null)}>
              Fortryd
            </button>
          </div>
        )}
      </section>

      <section className="card danger-zone">
        <h2>Nulstil</h2>
        <p className="muted">Sletter alle profiler, fremskridt og runder på denne enhed. PIN og indstillinger beholdes. Skriv SLET for at bekræfte.</p>
        <div className="btn-row">
          <input className="input" value={resetText} onChange={(e) => setResetText(e.target.value)} aria-label="Skriv SLET for at bekræfte" placeholder="SLET" />
          <button
            type="button"
            className="btn btn-danger"
            disabled={resetText.trim().toUpperCase() !== 'SLET'}
            onClick={() => {
              resetAll()
              setResetText('')
              setMsg({ ok: true, text: 'Alt er nulstillet.' })
            }}
          >
            <Icon name="trash" /> Nulstil alt
          </button>
        </div>
      </section>
    </>
  )
}
