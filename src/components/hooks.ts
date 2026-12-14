import { useEffect, useRef, useState } from 'react'

export function useReducedMotion(): boolean {
  const get = (): boolean => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch {
      return false
    }
  }
  const [r, setR] = useState(get)
  useEffect(() => {
    try {
      const m = window.matchMedia('(prefers-reduced-motion: reduce)')
      const on = (): void => setR(m.matches)
      m.addEventListener('change', on)
      return () => m.removeEventListener('change', on)
    } catch {
      return
    }
  }, [])
  return r
}

/** Animeret talværdi (kun til visning) */
export function useAnimatedNumber(target: number, ms = 600): number {
  const reduced = useReducedMotion()
  const [v, setV] = useState(target)
  const from = useRef(target)
  useEffect(() => {
    if (reduced) {
      setV(target)
      from.current = target
      return
    }
    const start = performance.now()
    const a = from.current
    let raf = 0
    const tick = (t: number): void => {
      const k = Math.min(1, (t - start) / ms)
      const e = 1 - Math.pow(1 - k, 3)
      setV(a + (target - a) * e)
      if (k < 1) raf = requestAnimationFrame(tick)
      else from.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms, reduced])
  return v
}
