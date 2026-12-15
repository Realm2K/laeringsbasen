/** Byg et tal med blå tierstænger og orange enerklodser. Træk-og-slip (Pointer Events) ELLER tryk. */
import { useEffect, useRef, useState } from 'react'
import { talTilOrd, tiereOgEnere } from '../../core/talord'
import { speak } from '../../speech/speech'
import { sfx } from '../../speech/sound'
import { Icon } from '../Icon'

export function TensOnesBuilder({ tens, ones, onChange, max = 100, speakLive = true }: { tens: number; ones: number; onChange: (t: number, o: number) => void; max?: number; speakLive?: boolean }) {
  const matRef = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<{ kind: 't' | 'o'; x: number; y: number } | null>(null)
  const [picked, setPicked] = useState<'t' | 'o' | null>(null)
  const startPos = useRef<{ x: number; y: number } | null>(null)
  const suppressClick = useRef(false)
  const value = tens * 10 + ones
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!speakLive) return
    const id = window.setTimeout(() => speak(`${tiereOgEnere(Math.min(value, 100))}. ${talTilOrd(Math.min(value, 999))}.`), 450)
    return () => window.clearTimeout(id)
  }, [value, speakLive])

  const add = (k: 't' | 'o'): void => {
    if (k === 't' && tens < 10 && value + 10 <= max) onChange(tens + 1, ones)
    if (k === 'o' && value + 1 <= max) onChange(tens, ones + 1)
    sfx.tap()
  }
  const remove = (k: 't' | 'o'): void => {
    if (k === 't' && tens > 0) onChange(tens - 1, ones)
    if (k === 'o' && ones > 0) onChange(tens, ones - 1)
    sfx.tap()
  }

  const startDrag = (kind: 't' | 'o') => (e: React.PointerEvent) => {
    e.preventDefault()
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
    startPos.current = { x: e.clientX, y: e.clientY }
    suppressClick.current = false
    setDrag({ kind, x: e.clientX, y: e.clientY })
  }
  const moveDrag = (e: React.PointerEvent): void => {
    if (drag) setDrag({ ...drag, x: e.clientX, y: e.clientY })
  }
  const endDrag = (e: React.PointerEvent): void => {
    if (!drag) return
    const r = matRef.current?.getBoundingClientRect()
    const s0 = startPos.current
    const moved = s0 ? Math.hypot(e.clientX - s0.x, e.clientY - s0.y) > 10 : false
    if (moved) suppressClick.current = true
    if (moved && r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) add(drag.kind)
    setDrag(null)
  }

  return (
    <div className="tob">
      <div className="tob-supply" aria-label="Klodser du kan bruge">
        <button
          type="button"
          className={`tob-source tob-ten${picked === 't' ? ' picked' : ''}`}
          onPointerDown={startDrag('t')}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onClick={() => (suppressClick.current ? (suppressClick.current = false) : setPicked(picked === 't' ? null : 't'))}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), add('t'))}
          aria-label="Blå tierstang. Tryk for at vælge, tryk så på pladen."
        >
          <span className="bar-ten" />
          <span className="tob-label">tier</span>
        </button>
        <button
          type="button"
          className={`tob-source tob-one${picked === 'o' ? ' picked' : ''}`}
          onPointerDown={startDrag('o')}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onClick={() => (suppressClick.current ? (suppressClick.current = false) : setPicked(picked === 'o' ? null : 'o'))}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), add('o'))}
          aria-label="Orange enerklods. Tryk for at vælge, tryk så på pladen."
        >
          <span className="cube-one" />
          <span className="tob-label">ener</span>
        </button>
      </div>
      <div
        ref={matRef}
        className={`tob-mat${picked ? ' armed' : ''}${drag ? ' dropping' : ''}`}
        onClick={() => {
          if (picked) {
            add(picked)
          }
        }}
        role="region"
        aria-label={`Pladen: ${tiereOgEnere(Math.min(value, 100))}`}
      >
        <div className="tob-zone tob-zone-tens">
          <div className="tob-zone-title">Tiere</div>
          <div className="tob-items">
            {Array.from({ length: tens }, (_, i) => (
              <button
                type="button"
                key={i}
                className="bar-ten placed anim-pop"
                onClick={(e) => {
                  e.stopPropagation()
                  remove('t')
                }}
                aria-label="Fjern en tierstang"
              />
            ))}
          </div>
        </div>
        <div className="tob-zone tob-zone-ones">
          <div className="tob-zone-title">Enere</div>
          <div className="tob-items ones">
            {Array.from({ length: ones }, (_, i) => (
              <button
                type="button"
                key={i}
                className="cube-one placed anim-pop"
                onClick={(e) => {
                  e.stopPropagation()
                  remove('o')
                }}
                aria-label="Fjern en enerklods"
              />
            ))}
          </div>
        </div>
        {picked && <div className="tob-armed-hint">Tryk her for at lægge en {picked === 't' ? 'tier' : 'ener'}</div>}
      </div>
      <div className="tob-readout" aria-live="polite">
        <span className="tob-num">
          {tens > 0 && <span className="tens-digit">{tens}</span>}
          <span className="ones-digit">{ones > 9 && tens > 0 ? `+${ones}` : ones}</span>
        </span>
        <span className="tob-words">{tiereOgEnere(Math.min(value, 100))}</span>
        {ones >= 10 && (
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => {
              onChange(tens + 1, ones - 10)
              sfx.exchange()
            }}
          >
            <Icon name="swap" /> Byt 10 enere til 1 tier
          </button>
        )}
      </div>
      {drag && (
        <div className="drag-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          {drag.kind === 't' ? <span className="bar-ten" /> : <span className="cube-one" />}
        </div>
      )}
    </div>
  )
}
