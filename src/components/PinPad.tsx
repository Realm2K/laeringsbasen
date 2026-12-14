import { useEffect, useState } from 'react'
import { Icon } from './Icon'

/** 4-cifret PIN-tastatur. */
export function PinPad({ title, onComplete, error }: { title: string; onComplete: (pin: string) => void; error?: string | null }) {
  const [pin, setPin] = useState('')
  useEffect(() => {
    if (pin.length === 4) {
      const p = pin
      const id = window.setTimeout(() => {
        onComplete(p)
        setPin('')
      }, 150)
      return () => window.clearTimeout(id)
    }
    return undefined
  }, [pin, onComplete])
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (/^\d$/.test(e.key)) setPin((p) => (p.length < 4 ? p + e.key : p))
      if (e.key === 'Backspace') setPin((p) => p.slice(0, -1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className="pinpad">
      <h2 id="pin-title">{title}</h2>
      <div className="pin-dots" aria-label={`${pin.length} af 4 cifre`}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={i < pin.length ? 'on' : ''} />
        ))}
      </div>
      {error && (
        <p className="pin-error" role="alert">
          {error}
        </p>
      )}
      <div className="pin-keys" role="group" aria-labelledby="pin-title">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) =>
          k === '' ? (
            <span key={i} />
          ) : (
            <button
              type="button"
              key={i}
              className="key"
              onClick={() => setPin((p) => (k === '⌫' ? p.slice(0, -1) : p.length < 4 ? p + k : p))}
              aria-label={k === '⌫' ? 'Slet' : k}
            >
              {k === '⌫' ? <Icon name="back" /> : k}
            </button>
          ),
        )}
      </div>
    </div>
  )
}
