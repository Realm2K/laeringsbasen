import type { Page } from '@playwright/test'

export const PIN = '2580'

/** Samme hash som src/storage/store.ts (kun til at forberede testdata). */
export function hashPin(pin: string): string {
  let h = 5381
  for (let i = 0; i < pin.length; i++) h = (Math.imul(h, 33) + pin.charCodeAt(i)) >>> 0
  return `p${h.toString(36)}`
}

export interface SeedOpts {
  profiles?: { id: string; name: string; avatar: string; world: 'smaa-tal' | 'brok-decimal' }[]
  progress?: Record<string, unknown>
  sessions?: unknown[]
  e2e?: boolean
}

export const LEO = { id: 'leo1', name: 'Leonora', avatar: 'raev', world: 'smaa-tal' as const }
export const FRED = { id: 'fred1', name: 'Frederik', avatar: 'raket', world: 'brok-decimal' as const }

/** Læg data i localStorage før siden starter. */
export async function seed(page: Page, opts: SeedOpts = {}): Promise<void> {
  const data = {
    version: 2,
    pinHash: hashPin(PIN),
    profiles: (opts.profiles ?? [LEO, FRED]).map((p) => ({ ...p, createdAt: 1_700_000_000_000 })),
    progress: opts.progress ?? {},
    sessions: opts.sessions ?? [],
    settings: { sound: false, speechRate: 9, autoRead: false },
  }
  await page.addInitScript(
    ([d, e2e]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem('laeringsbasen:data', d as string)
        sessionStorage.setItem('seeded', '1')
      }
      if (e2e) localStorage.setItem('laeringsbasen:e2e', '1')
      localStorage.setItem('laeringsbasen:speechnote-ok', '1')
    },
    [JSON.stringify(data), opts.e2e ?? true] as const,
  )
}

export async function typePin(page: Page, pin = PIN): Promise<void> {
  for (const d of pin) await page.getByRole('button', { name: d, exact: true }).click()
}

/** Spil en hel runde med test-krogen (rigtigt svar hver gang). */
export async function playRound(page: Page, maxTasks = 14): Promise<void> {
  const end = page.locator('.round-end')
  for (let i = 0; i < maxTasks; i++) {
    const worked = page.getByRole('button', { name: /Nu prøver jeg/ })
    const solve = page.getByTestId('e2e-solve')
    await Promise.race([worked.waitFor({ timeout: 8000 }), solve.waitFor({ state: 'attached', timeout: 8000 })]).catch(() => {})
    if (await worked.isVisible().catch(() => false)) await worked.click()
    await solve.waitFor({ state: 'attached', timeout: 8000 })
    await solve.dispatchEvent('click')
    await page.locator('.fb-next').click()
    const why = page.locator('.feedback.why')
    if (await why.isVisible().catch(() => false)) await why.locator('.fb-actions .btn-primary').click()
    await page.waitForTimeout(50)
    if (await end.isVisible().catch(() => false)) return
  }
  await end.waitFor({ timeout: 5000 })
}
