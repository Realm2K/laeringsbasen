/**
 * Skærme i WebKitGTK (Safari-motoren): lægger testdata ind, besøger forside, kort, base, runder (også med forkert svar),
 * spil og mentor, kører layout-revisionen og gemmer screenshots. Se scripts/webkit.mjs for opsætning.
 * Brug: node scripts/webkit-screens.mjs [bredde] [højde] [mappe]
 */
import fs from 'node:fs'
import { session } from './webkit.mjs'
import { auditLayout } from '../tests/layout-audit.mjs'

const [w = '1024', h = '768', out = '/tmp/wk-shots'] = process.argv.slice(2)
const BASE = process.env.BASE_URL ?? 'http://localhost:4318/'
fs.mkdirSync(out, { recursive: true })
const games = ['hoejest-vinder', 'gaet-mit-tal', 'talgaden', 'ballonerne', 'krokodillen', 'froeens-bro', 'klodsfabrikken', 'ram-tallet', 'butikken', 'decimal-duel', 'makkerpar']
const unlocked = games.map((g) => `spil:${g}`)
const hashPin = (pin) => {
  let x = 5381
  for (let i = 0; i < pin.length; i++) x = (Math.imul(x, 33) + pin.charCodeAt(i)) >>> 0
  return `p${x.toString(36)}`
}
const data = {
  version: 2,
  pinHash: hashPin('2580'),
  profiles: [
    { id: 'leo1', name: 'Leonora', avatar: 'raev', world: 'smaa-tal', createdAt: 1_700_000_000_000 },
    { id: 'fred1', name: 'Frederik', avatar: 'raket', world: 'brok-decimal', createdAt: 1_700_000_000_000 },
  ],
  progress: { leo1: { unlocked }, fred1: { unlocked } },
  sessions: [],
  settings: { sound: false, speechRate: 9, autoRead: false },
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const s = await session({ width: Number(w), height: Number(h) })
let total = 0
const check = async (name) => {
  await sleep(900)
  const issues = (await s.exec(`return (${auditLayout.toString()})()`)).filter((i) => i.kind !== 'loose')
  total += issues.length
  console.log(`${issues.length ? '✗' : '✓'} ${name}${issues.length ? '\n  ' + issues.map((i) => `${i.kind} ${i.el} ${i.detail}`).join('\n  ') : ''}`)
  await s.shot(`${out}/${name}.png`)
}
try {
  await s.go(BASE)
  await s.exec(`localStorage.setItem('laeringsbasen:data', arguments[0]); localStorage.setItem('laeringsbasen:e2e','1'); localStorage.setItem('laeringsbasen:speechnote-ok','1'); sessionStorage.setItem('laeringsbasen:mentor-open','1'); return 1`, [JSON.stringify(data)])
  await s.go(BASE + '#/')
  await s.exec('location.reload(); return 1')
  await sleep(800)
  await check('01-forside')
  await s.go(BASE + '#/b/leo1')
  await check('10-leo-kort')
  await s.go(BASE + '#/b/leo1/spil')
  await check('11-legepladsen')
  await s.go(BASE + '#/b/fred1')
  await check('20-fred-base')
  for (const [who, skill] of [['leo1', 'l1-flest5'], ['leo1', 'l7-tegn'], ['leo1', 'l4-tallinje'], ['leo1', 'l6-tieren-foerst'], ['fred1', 'd1-tiendedele'], ['fred1', 'd2-hundrededele'], ['fred1', 'd6-plusminus'], ['fred1', 'b3-sammenlign'], ['fred1', 'br1-bro'], ['fred1', 'd5-tallinje']]) {
    await s.go(`${BASE}#/b/${who}/runde/${skill}`)
    await sleep(600)
    await s.exec("const b = [...document.querySelectorAll('button')].find((x) => /Nu prøver jeg/.test(x.textContent)); if (b) b.click(); return 1")
    await check(`30-${skill}`)
    await s.exec("document.querySelector('[data-testid=e2e-wrong]')?.click(); return 1")
    await sleep(400)
    await s.exec("document.querySelector('.feedback')?.scrollIntoView({ block: 'center' }); return 1")
    await check(`31-${skill}-feedback`)
  }
  for (const g of games) {
    const who = ['hoejest-vinder', 'gaet-mit-tal', 'talgaden', 'ballonerne', 'krokodillen', 'froeens-bro', 'klodsfabrikken'].includes(g) ? 'leo1' : 'fred1'
    await s.go(`${BASE}#/b/${who}/spil/${g}`)
    await sleep(500)
    await check(`40-${g}`)
    await s.exec("document.querySelector('.opponent-pick .btn-primary')?.click(); return 1")
    await check(`41-${g}-i-gang`)
  }
  for (const sub of ['', 'barn/leo1', 'barn/fred1', 'profiler', 'tavle', 'print', 'data', 'guide']) {
    await s.go(`${BASE}#/mentor/${sub}`)
    await check(`50-mentor-${sub.replace('/', '-') || 'overblik'}`)
  }
  // stemmeindstillinger med Microsoft valgt (uden nøgle, så intet hentes)
  await s.exec(`localStorage.setItem('laeringsbasen:stemme', JSON.stringify({ engine: 'microsoft' })); return 1`)
  await s.go(`${BASE}#/om`)
  await s.go(`${BASE}#/mentor/data`)
  await s.exec('location.reload(); return 1')
  await sleep(800)
  await s.exec("document.querySelector('.ms-guide')?.setAttribute('open', ''); document.querySelector('.voice-settings')?.scrollIntoView(); return 1")
  await check('51-mentor-stemme-microsoft')
  await s.exec("localStorage.setItem('laeringsbasen:stemme', JSON.stringify({ engine: 'enhed' })); return 1")
} finally {
  await s.close()
}
console.log(`\n${total} fejl i alt`)
process.exitCode = total ? 1 : 0
