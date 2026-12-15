import { expect, test, type Page } from '@playwright/test'
import { auditLayout } from '../layout-audit.mjs'
import { LEO, FRED, PIN, seed, typePin } from './helpers'

/**
 * Layout-revision: alle opgavetyper (via galleriet) og alle skærme må ikke have ting,
 * der stikker ud af deres kasse, overlapper eller giver vandret scroll. Se tests/layout-audit.mjs.
 */
type Issue = { kind: string; key: string; el: string; detail: string }

async function audit(page: Page, label: string): Promise<Issue[]> {
  await page.waitForTimeout(150)
  const issues = (await page.evaluate(auditLayout)) as Issue[]
  const real = issues.filter((i) => i.kind !== 'loose')
  if (real.length) console.log(`\n[${label}]\n` + real.map((i) => `${i.kind} ${i.key} ${i.el} ${i.detail}`).join('\n'))
  return real
}

test.describe('layout', () => {
  for (const world of ['smaa-tal', 'brok-decimal'] as const) {
    test(`galleri: alle opgaver i ${world}`, async ({ page }) => {
      test.setTimeout(120_000)
      await seed(page)
      await page.goto(`./#/galleri?world=${world}&seeds=2`)
      await expect(page.locator('.gal-item').first()).toBeVisible({ timeout: 30_000 })
      expect(await audit(page, `galleri ${world}`)).toEqual([])
    })
  }

  test('skærme: forside, kort, base, runde, spil og mentor', async ({ page }) => {
    test.setTimeout(120_000)
    const all = ['hoejest-vinder', 'gaet-mit-tal', 'talgaden', 'ballonerne', 'krokodillen', 'froeens-bro', 'klodsfabrikken', 'ram-tallet', 'butikken', 'decimal-duel', 'makkerpar']
    const unlocked = all.map((g) => `spil:${g}`)
    await seed(page, { progress: { leo1: { unlocked }, fred1: { unlocked } } })
    const found: Issue[] = []
    const visit = async (hash: string, ready: string) => {
      await page.goto(`./${hash}`)
      await expect(page.locator(ready).first()).toBeVisible()
      found.push(...(await audit(page, hash)))
    }
    await visit('#/', '.home, main')
    await visit(`#/b/${LEO.id}`, '.map, main')
    await visit(`#/b/${FRED.id}`, 'main')
    await visit(`#/b/${LEO.id}/spil`, '.hub-grid')
    await visit('#/om', 'main')
    for (const g of all) {
      const who = ['hoejest-vinder', 'gaet-mit-tal', 'talgaden', 'ballonerne', 'krokodillen', 'froeens-bro', 'klodsfabrikken'].includes(g) ? LEO.id : FRED.id
      await page.goto(`./#/b/${who}/spil/${g}`)
      await expect(page.locator('.game, .opponent-pick').first()).toBeVisible()
      const cpu = page.locator('.opponent-pick .btn-primary')
      if (await cpu.isVisible().catch(() => false)) await cpu.click()
      await expect(page.locator('.game').first()).toBeVisible()
      found.push(...(await audit(page, g)))
    }
    await page.goto('./#/mentor')
    await typePin(page, PIN)
    await expect(page.getByRole('heading', { name: 'Overblik' })).toBeVisible()
    found.push(...(await audit(page, 'mentor')))
    for (const sub of [`barn/${LEO.id}`, `barn/${FRED.id}`, 'profiler', 'tavle', 'print', 'data', 'guide']) {
      await page.goto(`./#/mentor/${sub}`)
      await expect(page.locator('main h1, main h2').first()).toBeVisible()
      found.push(...(await audit(page, `mentor/${sub}`)))
    }
    expect(found).toEqual([])
  })
})
