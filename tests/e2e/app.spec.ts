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
    const leoGames = ['hoejest-vinder', 'gaet-mit-tal', 'talgaden', 'ballonerne', 'krokodillen', 'froeens-bro', 'klodsfabrikken']
    const all = [...leoGames, 'ram-tallet', 'butikken', 'decimal-duel', 'makkerpar']
    const unlocked = all.map((g) => `spil:${g}`)
    await seed(page, { progress: { leo1: { unlocked }, fred1: { unlocked } } })
    for (const g of all) {
      const who = leoGames.includes(g) ? LEO.id : FRED.id
      await page.goto(`./#/b/${who}/spil/${g}`)
      await expect(page.locator('.game, .opponent-pick').first()).toBeVisible()
      const cpu = page.locator('.opponent-pick .btn-primary')
      if (await cpu.isVisible().catch(() => false)) await cpu.click()
      await expect(page.locator('.game').first()).toBeVisible()
    }
    expect(errors).toEqual([])
  })
})

test.describe('Leonoras legeplads', () => {
  const allOpen = { leo1: { unlocked: ['spil:ballonerne', 'spil:krokodillen', 'spil:froeens-bro', 'spil:klodsfabrikken'] } }

  test('teltet på kortet åbner legepladsen – låste spil fortæller hvorfor', async ({ page }) => {
    await seed(page)
    await page.goto(`./#/b/${LEO.id}`)
    await page.getByRole('button', { name: /^Legepladsen/ }).click()
    await expect(page.getByText('Legepladsen', { exact: true })).toBeVisible()
    await expect(page.locator('.hub-tile')).toHaveCount(7)
    // Ballonerne er altid åben; Krokodillen kræver bane 2
    await expect(page.getByRole('button', { name: /^Ballonerne/ })).not.toHaveClass(/locked/)
    await expect(page.getByRole('button', { name: 'Krokodillen (låst)' })).toBeVisible()
    await page.getByRole('button', { name: 'Krokodillen (låst)' }).click()
    await expect(page).toHaveURL(/\/spil$/)
    await page.getByRole('button', { name: /^Ballonerne/ }).click()
    await expect(page.locator('.bal-game')).toBeVisible()
    await page.getByRole('link', { name: 'Tilbage til legepladsen' }).click()
    await expect(page.locator('.hub-grid')).toBeVisible()
  })

  test('Ballonerne kan spilles færdig', async ({ page }) => {
    await seed(page, { progress: allOpen })
    await page.goto(`./#/b/${LEO.id}/spil/ballonerne`)
    const asks = ['max', 'max', 'max', 'min', 'min', 'asc', 'asc', 'asc']
    for (let r = 0; r < asks.length; r++) {
      await expect(page.locator('.game-score')).toContainText(`${r + 1}/8`)
      const balloons = page.locator('button.bal')
      const read = async (): Promise<number[]> => (await balloons.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''))).map((l) => Number(l.match(/\d+/)?.[0]))
      const vals = await read()
      const order = asks[r] === 'max' ? [Math.max(...vals)] : asks[r] === 'min' ? [Math.min(...vals)] : [...vals].sort((a, b) => a - b)
      for (const v of order) {
        // ballonerne svæver hele tiden – klik sendes direkte til knappen
        await balloons.nth((await read()).indexOf(v)).dispatchEvent('click')
        await page.waitForTimeout(150)
      }
      if (r < asks.length - 1) await expect(page.locator('.game-score')).toContainText(`${r + 2}/8`, { timeout: 6000 })
    }
    await expect(page.getByRole('heading', { name: 'Godt spillet!' })).toBeVisible({ timeout: 6000 })
    await expect(page.getByRole('link', { name: /Flere spil/ })).toBeVisible()
  })

  test('Krokodillen spiser det største', async ({ page }) => {
    await seed(page, { progress: allOpen })
    await page.goto(`./#/b/${LEO.id}/spil/krokodillen`)
    for (let r = 0; r < 8; r++) {
      await page.locator('.croc-plate:not([disabled])').first().waitFor()
      const labels = await page.locator('.croc-plate').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''))
      const [a, b] = labels.map((l) => Number(l.match(/\d+/)?.[0]))
      if (a === b) await page.getByRole('button', { name: 'Lige mange' }).click()
      else await page.locator('.croc-plate').nth(a! > b! ? 0 : 1).click()
      await expect(page.locator('.croc-sentence')).toBeVisible()
      await page.getByRole('button', { name: 'Næste' }).click()
    }
    await expect(page.getByRole('heading', { name: 'Godt spillet!' })).toBeVisible()
    await expect(page.locator('.end-star.on')).toHaveCount(3)
  })

  test('Frøens bro: stenene lægges fra mindst til størst', async ({ page }) => {
    await seed(page, { progress: allOpen })
    await page.goto(`./#/b/${LEO.id}/spil/froeens-bro`)
    for (let r = 0; r < 5; r++) {
      await page.locator('.bro-tray .bro-stone').first().waitFor()
      const vals = (await page.locator('.bro-tray .bro-stone').allInnerTexts()).map((t) => Number(t.replace(/\D/g, ''))).sort((a, b) => a - b)
      for (const v of vals) await page.locator('.bro-tray').getByRole('button', { name: `Sten med ${v}`, exact: true }).click()
      await page.getByRole('button', { name: 'Næste bro' }).click({ timeout: 6000 })
    }
    await expect(page.getByRole('heading', { name: 'Godt spillet!' })).toBeVisible()
  })

  test('Klodsfabrikken: byg bestillingen og send pakken', async ({ page }) => {
    await seed(page, { progress: allOpen })
    await page.goto(`./#/b/${LEO.id}/spil/klodsfabrikken`)
    for (let r = 0; r < 6; r++) {
      const target = Number((await page.locator('.kf-ticket').getAttribute('aria-label'))?.match(/\d+/)?.[0])
      // en valgt klods bliver valgt – tryk på pladen én gang pr. klods
      await page.locator('.tob-ten').click()
      for (let t = 0; t < Math.floor(target / 10); t++) await page.locator('.tob-mat').click({ position: { x: 10, y: 10 } })
      if (target % 10) await page.locator('.tob-one').click()
      for (let o = 0; o < target % 10; o++) await page.locator('.tob-mat').click({ position: { x: 10, y: 10 } })
      await expect(page.locator('.tob-num')).toHaveText(String(target))
      await page.getByRole('button', { name: /Send pakken/ }).click()
      await page.getByRole('button', { name: 'Næste bestilling' }).click()
    }
    await expect(page.getByRole('heading', { name: 'Godt spillet!' })).toBeVisible()
  })
})

/** En lille, gyldig lydfil (WAV, 0,1 s stilhed) som stand-in for Microsofts mp3. */
function wav(): Buffer {
  const n = 2205
  const b = Buffer.alloc(44 + n * 2)
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12)
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(22050, 24); b.writeUInt32LE(44100, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34)
  b.write('data', 36); b.writeUInt32LE(n * 2, 40)
  return b
}

test.describe('Microsofts stemme', () => {
  const KEY = 'testnoegle-0123456789abcdef'
  const TTS = 'https://northeurope.tts.speech.microsoft.com/cognitiveservices/v1'

  test('nøgle i mentor → lyden hentes én gang, gemmes, og navne sendes ikke', async ({ page }) => {
    const bodies: string[] = []
    const keys: string[] = []
    const warnings: string[] = []
    page.on('console', (m) => (m.type() === 'warning' || m.type() === 'error') && warnings.push(m.text()))
    await page.route(TTS, async (route) => {
      const r = route.request()
      if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' } })
      bodies.push(r.postData() ?? '')
      keys.push(r.headers()['ocp-apim-subscription-key'] ?? '')
      await route.fulfill({ status: 200, body: wav(), headers: { 'content-type': 'audio/mpeg', 'access-control-allow-origin': '*' } })
    })
    await seed(page)
    await page.goto('./#/mentor/data')
    await typePin(page, PIN)
    await page.getByText('Microsofts stemme (Azure)').click()
    await page.getByLabel('Nøgle (Key 1)').fill(KEY)
    await expect(page.getByLabel('Område')).toHaveValue('northeurope')
    await page.getByRole('button', { name: 'Prøv stemmen' }).click()
    await expect(page.getByText('Microsoft-stemmen virker')).toBeVisible()
    expect(bodies).toHaveLength(1)
    expect(keys[0]).toBe(KEY)
    expect(bodies[0]).toContain("name='da-DK-ChristelNeural'")
    expect(bodies[0]).toContain('tre fjerdedele')
    // anden gang kommer lyden fra enheden
    await page.getByRole('button', { name: 'Prøv stemmen' }).click()
    await expect(page.getByText('Microsoft-stemmen virker')).toBeVisible()
    expect(bodies).toHaveLength(1)
    await expect(page.getByText(/1 gemt nu/)).toBeVisible()
    // nøglen kommer ikke med i børnenes data / sikkerhedskopien
    expect(await page.evaluate(() => localStorage.getItem('laeringsbasen:data') ?? '')).not.toContain(KEY)
    // forsiden hilser på Leonora – uden at sende hendes navn
    await page.goto('./')
    await page.getByRole('button', { name: /Leonora/ }).click()
    await expect.poll(() => bodies.length).toBeGreaterThan(1)
    expect(bodies.join('\n')).not.toContain('Leonora')
    expect(bodies.at(-1)).toContain('Hej!')
    // lyden blev afspillet med Microsoft-stemmen (ingen tilbagefald til enhedens stemme)
    await page.waitForTimeout(500)
    expect(warnings.filter((w) => w.includes('Microsoft-stemmen'))).toEqual([])
  })

  test('forkert nøgle giver en klar besked', async ({ page }) => {
    await page.route(TTS, (route) =>
      route.request().method() === 'OPTIONS'
        ? route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } })
        : route.fulfill({ status: 401, body: '', headers: { 'access-control-allow-origin': '*' } }),
    )
    await seed(page)
    await page.goto('./#/mentor/data')
    await typePin(page, PIN)
    await page.getByText('Microsofts stemme (Azure)').click()
    await page.getByLabel('Nøgle (Key 1)').fill(KEY)
    await page.getByRole('button', { name: 'Prøv stemmen' }).click()
    await expect(page.getByText('Microsoft afviste nøglen')).toBeVisible()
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
    await page.locator('.tob-mat').click({ position: { x: 10, y: 10 } })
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
