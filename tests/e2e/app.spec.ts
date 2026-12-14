import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { FRED, LEO, PIN, playRound, seed, typePin } from './helpers'

test.describe('første opstart', () => {
  test('vælg PIN og opret profil', async ({ page }) => {
    await page.goto('./')
    await expect(page.getByRole('heading', { name: 'Vælg en PIN' })).toBeVisible()
    await typePin(page, '1357')
    await expect(page.getByRole('heading', { name: 'Gentag din PIN' })).toBeVisible()
    await typePin(page, '1357')
    await page.getByLabel('Fornavn').fill('Testbarn')
    await page.getByText('Brøk- og decimalbasen').click()
    await page.getByRole('button', { name: 'Opret profil' }).click()
    await expect(page.getByRole('button', { name: /Testbarn/ })).toBeVisible()
    // data er gemt og overlever genindlæsning
    await page.reload()
    await expect(page.getByRole('button', { name: /Testbarn/ })).toBeVisible()
  })

  test('forskellige PIN-koder afvises', async ({ page }) => {
    await page.goto('./')
    await typePin(page, '1111')
    await expect(page.getByRole('heading', { name: 'Gentag din PIN' })).toBeVisible()
    await typePin(page, '2222')
    await expect(page.getByText('De to PIN-koder var ikke ens')).toBeVisible()
  })
})

test.describe('Leonoras verden', () => {
  test('kortet og en hel runde', async ({ page }) => {
    await seed(page)
    await page.goto('./')
    await page.getByRole('button', { name: /Leonora/ }).click()
    await expect(page.locator('.map')).toBeVisible()
    await page.getByRole('button', { name: /Bane 1:/ }).click()
    await expect(page.locator('.task')).toBeVisible()
    await playRound(page)
    await expect(page.getByRole('heading', { name: 'Godt arbejde!' })).toBeVisible()
    await expect(page.getByText('Det lærte du i dag')).toBeVisible()
    await page.getByRole('link', { name: /Til kortet/ }).click()
    await expect(page.locator('.map')).toBeVisible()
    await expect(page.locator('.star-count')).not.toContainText(/^\s*0\s*$/)
  })

  test('forkert svar giver visuel forklaring – aldrig "Forkert"', async ({ page }) => {
    await seed(page)
    await page.goto(`./#/b/${LEO.id}/runde/l7-tegn`)
    const worked = page.getByRole('button', { name: /Nu prøver jeg/ })
    if (await worked.isVisible().catch(() => false)) await worked.click()
    await page.getByTestId('e2e-wrong').dispatchEvent('click')
    await expect(page.getByText('Lad os tjekke det sammen')).toBeVisible()
    await expect(page.locator('.fb-proof')).toBeVisible()
    await expect(page.locator('body')).not.toContainText(/Forkert/i)
    await page.getByRole('button', { name: /Prøv igen/ }).click()
    await expect(page.locator('.feedback')).toHaveCount(0)
  })

  test('hjælp i tre trin', async ({ page }) => {
    await seed(page)
    await page.goto(`./#/b/${LEO.id}/runde/l1-flest5`)
    const hint = page.locator('.hint-btn')
    for (let i = 1; i <= 3; i++) {
      await hint.click()
      await expect(page.locator('.hint-card')).toBeVisible()
    }
    await expect(hint).toBeDisabled()
  })
})

test.describe('Frederiks verden', () => {
  test('basen og en hel mission', async ({ page }) => {
    await seed(page)
    await page.goto(`./#/b/${FRED.id}`)
    await expect(page.getByRole('heading', { name: /Brøk- og decimalbasen/ })).toBeVisible()
    await page.getByRole('button', { name: /^Tiendedele\./ }).click()
    await playRound(page)
    await expect(page.getByRole('heading', { name: 'Mission fuldført' })).toBeVisible()
    await expect(page.getByText(/af 10 rigtige/)).toBeVisible()
  })

  test('alle spil kan åbnes uden fejl', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    const all = ['hoejest-vinder', 'gaet-mit-tal', 'talgaden', 'ram-tallet', 'butikken', 'decimal-duel', 'makkerpar']
    const unlocked = all.map((g) => `spil:${g}`)
    await seed(page, { progress: { leo1: { unlocked }, fred1: { unlocked } } })
    for (const g of all) {
      const who = ['hoejest-vinder', 'gaet-mit-tal', 'talgaden'].includes(g) ? LEO.id : FRED.id
      await page.goto(`./#/b/${who}/spil/${g}`)
      await expect(page.locator('.game, .opponent-pick').first()).toBeVisible()
      const cpu = page.locator('.opponent-pick .btn-primary')
      if (await cpu.isVisible().catch(() => false)) await cpu.click()
      await expect(page.locator('.game').first()).toBeVisible()
    }
    expect(errors).toEqual([])
  })
})

test.describe('mentor', () => {
  test('PIN-port, overblik, profiler og forklar-tavle', async ({ page }) => {
    await seed(page)
    await page.goto('./#/mentor')
    await typePin(page, '0000')
    await expect(page.getByText('Den PIN passer ikke')).toBeVisible()
    await typePin(page, PIN)
    await expect(page.getByRole('heading', { name: 'Overblik' })).toBeVisible()
    await expect(page.locator('.ov-card')).toHaveCount(2)
    await page.getByRole('link', { name: /Se Leonoras side/ }).click()
    await page.getByRole('button', { name: 'Dagens fokus' }).first().click()
    await expect(page.getByRole('button', { name: 'Dagens fokus' }).first()).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('link', { name: 'Profiler' }).click()
    await page.getByRole('button', { name: /Ny profil/ }).click()
    await page.getByLabel('Fornavn').fill('Ny Elev')
    await page.getByRole('button', { name: 'Opret profil' }).click()
    await expect(page.getByText('Ny Elev')).toBeVisible()
    await page.getByRole('link', { name: 'Forklar' }).click()
    await page.getByRole('tab', { name: 'Tiere og enere' }).click()
    await page.locator('.tob-ten').click()
    await page.locator('.tob-mat').click()
    await expect(page.locator('.tob-words')).toContainText('tre tiere og syv enere')
    // fokus-flaget vises på Leonoras kort
    await page.goto(`./#/b/${LEO.id}`)
    await expect(page.locator('.stop-focus')).toHaveCount(1)
  })

  test('print: A4-ark med facit på egen side', async ({ page }) => {
    await seed(page)
    await page.goto('./#/mentor/print')
    await typePin(page, PIN)
    await page.getByLabel('Bane / færdighed').selectOption('d4-sammenlign')
    await expect(page.locator('.sheet-task')).toHaveCount(8)
    await expect(page.locator('.sheet.facit li')).toHaveCount(8)
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('.print-form')).toBeHidden()
    await expect(page.locator('.sheet').first()).toBeVisible()
    const pdf = await page.pdf({ format: 'A4' }).catch(() => null) // kun i headless Chromium
    if (pdf) expect(pdf.byteLength).toBeGreaterThan(5000)
  })

  test('eksport og import af data', async ({ page }) => {
    await seed(page)
    await page.goto('./#/mentor/data')
    await typePin(page, PIN)
    const dl = page.waitForEvent('download')
    await page.getByRole('button', { name: /Gem sikkerhedskopi/ }).click()
    const file = await dl
    const path = await file.path()
    const fs = await import('node:fs')
    const json = JSON.parse(fs.readFileSync(path, 'utf8'))
    expect(json.profiles.map((p: { name: string }) => p.name)).toEqual(['Leonora', 'Frederik'])
    // nulstil, og læs filen ind igen
    await page.getByLabel('Skriv SLET for at bekræfte').fill('SLET')
    await page.getByRole('button', { name: /Nulstil alt/ }).click()
    await expect(page.getByText('0 profiler')).toBeVisible()
    await page.getByTestId('import-file').setInputFiles(path)
    await page.getByRole('button', { name: 'Ja, læs ind' }).click()
    await expect(page.getByText('Data er læst ind.')).toBeVisible()
    await expect(page.getByText('2 profiler')).toBeVisible()
    // ugyldig fil giver en venlig fejl
    await page.getByTestId('import-file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"nej":1}') })
    await page.getByRole('button', { name: 'Ja, læs ind' }).click()
    await expect(page.getByText(/kunne ikke læses/)).toBeVisible()
  })
})

test('virker offline efter første besøg', async ({ page, context }) => {
  await seed(page)
  await page.goto('./')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Hvem skal lære i dag?' })).toBeVisible()
  await page.goto(`./#/b/${FRED.id}/runde/d1-tiendedele`)
  await expect(page.locator('.task')).toBeVisible()
  await page.goto('./#/mentor')
  await expect(page.getByRole('heading', { name: /PIN/ })).toBeVisible()
  await context.setOffline(false)
})

test('korrupte data giver en venlig besked i stedet for en hvid side', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('laeringsbasen:data', '{ikke json'))
  await page.goto('./')
  await expect(page.locator('.storage-banner')).toBeVisible()
})

test.describe('tilgængelighed (axe)', () => {
  const pages = [
    ['forside', './'],
    ['om', './#/om'],
    ['leo-kort', `./#/b/${LEO.id}`],
    ['leo-runde', `./#/b/${LEO.id}/runde/l6-tieren-foerst`],
    ['fred-base', `./#/b/${FRED.id}`],
    ['fred-runde', `./#/b/${FRED.id}/runde/d4-sammenlign`],
    ['fred-broek', `./#/b/${FRED.id}/runde/b2-taeller-naevner`],
  ] as const
  for (const [name, url] of pages) {
    test(name, async ({ page }) => {
      await seed(page, { progress: { leo1: { unlocked: ['l6-tieren-foerst'] }, fred1: { unlocked: ['b2-taeller-naevner', 'd4-sammenlign'] } } })
      await page.goto(url)
      await page.waitForTimeout(800)
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([])
    })
  }
  test('mentor', async ({ page }) => {
    await seed(page)
    await page.goto('./#/mentor')
    await typePin(page, PIN)
    for (const sub of ['', '/barn/fred1', '/tavle', '/print', '/data']) {
      await page.goto(`./#/mentor${sub}`)
      await page.waitForTimeout(500)
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
      const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      expect(bad.map((v) => `${sub} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([])
    }
  })
})
