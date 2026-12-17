/**
 * Screenshots af alle hovedskærme i alle størrelser (gennemses manuelt).
 * Kør: SCREENS=1 PW_CHROME=/usr/bin/google-chrome npx playwright test screens
 */
import { test, type Page } from '@playwright/test'
import { FRED, LEO, PIN, playRound, seed, typePin } from './helpers'

test.skip(!process.env.SCREENS, 'Kun når SCREENS=1')

const ALL_SKILLS = ['l1-flest5', 'l2-flest10', 'l3-trappe', 'l4-tallinje', 'l5-teen', 'l6-tieren-foerst', 'l7-tegn', 'd1-tiendedele', 'd2-hundrededele', 'd3-pladsvaerdi', 'd4-sammenlign', 'd5-tallinje', 'd6-plusminus', 'd7-afrunding', 'b1-lige-dele', 'b2-taeller-naevner', 'b3-sammenlign', 'b4-lige-store', 'b5-tallinje', 'b6-af-antal', 'b7-plus-minus', 'br1-bro']
const GAMES = ['hoejest-vinder', 'gaet-mit-tal', 'talgaden', 'ballonerne', 'krokodillen', 'froeens-bro', 'klodsfabrikken', 'ram-tallet', 'butikken', 'decimal-duel', 'makkerpar']

function prog(level = 1) {
  const day = (d: number) => new Date(Date.now() - d * 86400000).toISOString().slice(0, 10)
  const atts = (n: number, ok: number) => Array.from({ length: n }, (_, i) => ({ t: Date.now() - (n - i) * 3600000, day: day(i % 3), ok: i < ok, hinted: false, act: 'x' }))
  return {
    skills: { 'l1-flest5': { attempts: atts(10, 9), level, streak: 0, wrongStreak: 0, needWorked: false }, 'l2-flest10': { attempts: atts(8, 5), level, streak: 0, wrongStreak: 0, needWorked: false }, 'd1-tiendedele': { attempts: atts(10, 9), level, streak: 0, wrongStreak: 0, needWorked: false }, 'd2-hundrededele': { attempts: atts(6, 4), level, streak: 0, wrongStreak: 0, needWorked: false } },
    misconceptions: { CIFFERVENDING: { count: 4, last: Date.now() - 3600000 }, ENER_FØRST: { count: 2, last: Date.now() }, LANGT_ER_STORT: { count: 5, last: Date.now() }, BRØK_KOMMA: { count: 2, last: Date.now() } },
    timeMs: 47 * 60000,
    lastActive: Date.now() - 86400000,
    focusSkill: 'l3-trappe',
    unlocked: [...ALL_SKILLS, ...GAMES.map((g) => `spil:${g}`)],
    skipped: [],
    stars: 23,
    badges: ['foerste-mission', 'mestret:d1-tiendedele'],
    rounds: 6,
    timerChallenge: false,
  }
}

const sessions = [
  { id: 's1', profileId: 'leo1', start: Date.now() - 2 * 86400000, end: Date.now() - 2 * 86400000 + 300000, kind: 'runde', title: 'Hvem har flest?', skills: ['l1-flest5'], correct: 7, total: 8, stars: 3, misconceptions: [] },
  { id: 's2', profileId: 'fred1', start: Date.now() - 86400000, end: Date.now() - 86400000 + 360000, kind: 'runde', title: 'Tiendedele', skills: ['d1-tiendedele'], correct: 8, total: 10, stars: 3, misconceptions: ['LANGT_ER_STORT'] },
]

async function shot(page: Page, name: string, full = false): Promise<void> {
  await page.waitForTimeout(700)
  await page.screenshot({ path: `screenshots/out/${test.info().project.name}/${name}.png`, fullPage: full })
}

test('screens', async ({ page }) => {
  test.setTimeout(240_000)
  await seed(page, { progress: { leo1: prog(), fred1: prog() }, sessions })
  await page.goto('./')
  await shot(page, '01-forside')
  await page.goto('./#/om')
  await shot(page, '02-om', true)

  await page.goto(`./#/b/${LEO.id}`)
  await shot(page, '10-leo-kort')
  for (const s of ['l1-flest5', 'l3-trappe', 'l4-tallinje', 'l6-tieren-foerst', 'l7-tegn']) {
    await page.goto(`./#/b/${LEO.id}/runde/${s}`)
    const w = page.getByRole('button', { name: /Nu prøver jeg/ })
    if (await w.isVisible().catch(() => false)) await w.click()
    await shot(page, `11-leo-${s}`, true)
  }
  await page.getByTestId('e2e-wrong').dispatchEvent('click')
  await shot(page, '12-leo-feedback', true)
  await page.getByTestId('e2e-wrong').waitFor({ state: 'detached' })
  await page.locator('.fb-actions .btn-primary').first().click()
  await page.getByTestId('e2e-solve').dispatchEvent('click')
  await shot(page, '13-leo-rigtigt', true)

  await page.goto(`./#/b/${FRED.id}`)
  await shot(page, '20-fred-base', true)
  for (const s of ['d1-tiendedele', 'd3-pladsvaerdi', 'd4-sammenlign', 'd5-tallinje', 'd6-plusminus', 'b2-taeller-naevner', 'b4-lige-store', 'br1-bro']) {
    await page.goto(`./#/b/${FRED.id}/runde/${s}`)
    const w = page.getByRole('button', { name: /Nu prøver jeg/ })
    if (await w.isVisible().catch(() => false)) await w.click()
    await shot(page, `21-fred-${s}`, true)
  }
  await page.getByTestId('e2e-wrong').dispatchEvent('click')
  await shot(page, '22-fred-feedback', true)
  await page.locator('.hint-btn').waitFor({ state: 'detached' })

  await page.goto(`./#/b/${LEO.id}/spil`)
  await shot(page, '29-legepladsen', true)
  for (const g of GAMES) {
    const who = ['hoejest-vinder', 'gaet-mit-tal', 'talgaden', 'ballonerne', 'krokodillen', 'froeens-bro', 'klodsfabrikken'].includes(g) ? LEO.id : FRED.id
    await page.goto(`./#/b/${who}/spil/${g}`)
    await shot(page, `30-spil-${g}`, true)
    const cpu = page.locator('.opponent-pick .btn-primary')
    if (await cpu.isVisible().catch(() => false)) {
      await cpu.click()
      await shot(page, `31-spil-${g}-start`, true)
    }
  }

  await page.goto('./#/mentor')
  await shot(page, '40-mentor-pin')
  await typePin(page, PIN)
  await page.waitForSelector('.ov-grid')
  await shot(page, '41-mentor-overblik', true)
  await page.goto(`./#/mentor/barn/${FRED.id}`)
  await shot(page, '42-mentor-barn', true)
  await page.goto('./#/mentor/profiler')
  await shot(page, '43-mentor-profiler')
  await page.goto('./#/mentor/tavle')
  for (const t of ['Tierramme', 'Tiere og enere', 'Vippen', 'Zoom-tallinje', 'Hundredekvadrat', 'Positionstavle', 'Penge', 'Brøkvæggen', 'Brøkfigurer']) {
    await page.getByRole('tab', { name: t }).click()
    await shot(page, `44-tavle-${t.replace(/\s+/g, '-').toLowerCase()}`, true)
  }
  await page.goto('./#/mentor/print')
  await shot(page, '45-print', true)
  await page.emulateMedia({ media: 'print' })
  await shot(page, '46-print-medie', true)
  await page.emulateMedia({ media: 'screen' })
  await page.goto('./#/mentor/data')
  await shot(page, '47-data', true)
  await page.goto('./#/mentor/guide')
  await shot(page, '48-guide', true)
})

test('opsaetning', async ({ page }) => {
  await page.goto('./')
  await shot(page, '00-opsaet-pin')
})

test('slutskærme, eksempel og spil i gang', async ({ page }) => {
  test.setTimeout(120_000)
  const p = prog()
  ;(p.skills as Record<string, unknown>)['l5-teen'] = { attempts: [], level: 1, streak: 0, wrongStreak: 2, needWorked: true }
  ;(p.skills as Record<string, unknown>)['d3-pladsvaerdi'] = { attempts: [], level: 1, streak: 0, wrongStreak: 2, needWorked: true }
  await seed(page, { progress: { leo1: p, fred1: p } })
  await page.goto(`./#/b/${LEO.id}/runde/l5-teen`)
  await shot(page, '50-leo-eksempel-foerst', true)
  await playRound(page)
  await shot(page, '51-leo-slut', true)
  await page.goto(`./#/b/${FRED.id}/runde/d3-pladsvaerdi`)
  await shot(page, '52-fred-eksempel-foerst', true)
  await playRound(page)
  await shot(page, '53-fred-slut', true)
  await page.goto(`./#/b/${LEO.id}/spil/hoejest-vinder`)
  await page.locator('.opponent-pick .btn-primary').click()
  await page.getByRole('button', { name: /Træk kort/ }).click()
  await shot(page, '54-hoejest-vinder-kort', true)
  await page.goto(`./#/b/${FRED.id}/spil/makkerpar`)
  await page.locator('.mp-card').nth(0).click()
  await page.locator('.mp-card').nth(1).click()
  await shot(page, '55-makkerpar-vendt', true)
  await page.goto(`./#/b/${FRED.id}/spil/decimal-duel`)
  await page.locator('.opponent-pick .btn-primary').click()
  for (let i = 0; i < 3; i++) {
    await page.locator('.duel-board').first().locator('.duel-slot:not(:disabled)').first().click()
    await page.waitForTimeout(900)
  }
  await shot(page, '56-duel-dom', true)
  await page.locator('.duel-judge .btn').first().click()
  await shot(page, '57-duel-afsloering', true)
})

test('nye opgavetyper', async ({ page }) => {
  test.setTimeout(120_000)
  await seed(page, { progress: { leo1: prog(), fred1: prog() } })
  await page.goto('./')
  const cases: [string, string, string, number][] = [
    [LEO.id, 'l4-tallinje', 'l-mellem', 1], [LEO.id, 'l4-tallinje', 'l-mellem', 3], [LEO.id, 'l7-tegn', 'l-passer', 1], [LEO.id, 'l7-tegn', 'l-passer', 3],
    [FRED.id, 'b3-sammenlign', 'b-benchmark', 1], [FRED.id, 'b7-plus-minus', 'b-op-til-hel', 2], [FRED.id, 'd6-plusminus', 'd-op-til-1', 2], [FRED.id, 'd6-plusminus', 'd-op-til-1', 4],
  ]
  for (const [who, skill, act, level] of cases) {
    // test-krogen E2E_FORCE: tving aktivitet og niveau i runden
    await page.evaluate(([a, l]) => { localStorage.setItem('laeringsbasen:e2e-act', a); localStorage.setItem('laeringsbasen:e2e-level', l) }, [act, String(level)])
    await page.goto(`./#/b/${who}/runde/${skill}`)
    await page.reload()
    await page.locator('.task').waitFor()
    await shot(page, `60-${act}-L${level}`)
  }
  await page.evaluate(() => { localStorage.removeItem('laeringsbasen:e2e-act'); localStorage.removeItem('laeringsbasen:e2e-level') })
})

test('stemmeindstillinger', async ({ page }) => {
  await seed(page)
  await page.addInitScript(() => sessionStorage.setItem('laeringsbasen:mentor-open', '1'))
  await page.goto('./#/mentor/data')
  await page.getByText('Microsofts stemme (Azure)').click()
  await page.locator('.ms-guide summary').click()
  await page.locator('.voice-settings').scrollIntoViewIfNeeded()
  await shot(page, '49-stemme-microsoft', true)
})
