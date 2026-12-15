/**
 * Kører layout-revisionen (tests/layout-audit.mjs) i WebKitGTK via WebDriver – samme motor som Safari på iPad/Mac.
 * Forudsætter en kørende `vite preview` på :4318 og WebKitWebDriver på :4444 (se scripts/webkit.mjs).
 * Brug: node scripts/webkit-audit.mjs [bredde] [højde] [sti…]
 */
import { session } from './webkit.mjs'
import { auditLayout } from '../tests/layout-audit.mjs'

const [w = '1024', h = '768', ...paths] = process.argv.slice(2)
const BASE = process.env.BASE_URL ?? 'http://localhost:4318/'
const targets = paths.length
  ? paths
  : ['#/galleri?world=smaa-tal&seeds=2', '#/galleri?world=brok-decimal&seeds=2']
const s = await session({ width: Number(w), height: Number(h) })
let total = 0
try {
  await s.go(BASE)
  await s.exec("localStorage.setItem('laeringsbasen:e2e','1'); localStorage.setItem('laeringsbasen:speechnote-ok','1'); return 1")
  for (const t of targets) {
    await s.go(BASE + t)
    await s.exec("document.documentElement.classList.add('no-anim'); return 1")
    await new Promise((r) => setTimeout(r, 2500))
    const issues = await s.exec(`return (${auditLayout.toString()})()`)
    const real = issues.filter((i) => i.kind !== 'loose')
    total += real.length
    console.log(`\n== ${t} (${w}×${h}) – ${real.length} fejl, ${issues.length - real.length} løse`)
    for (const i of issues) console.log(`${i.kind.padEnd(8)} ${i.key}  ${i.el}  ${i.detail}`)
  }
} finally {
  await s.close()
}
process.exitCode = total ? 1 : 0
