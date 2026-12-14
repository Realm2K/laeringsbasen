import { useEffect } from 'react'
import type { WorldId } from '../generators/types'

/** Sætter verdens tema på <html>. null = neutral (mentor/forside). */
export function useWorldTheme(world: WorldId | null): void {
  useEffect(() => {
    const el = document.documentElement
    if (world) el.dataset.world = world
    else delete el.dataset.world
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', world === 'brok-decimal' ? '#0c1424' : world === 'smaa-tal' ? '#fff6e8' : '#f4f5f8')
  }, [world])
}
