/**
 * Layout-revision, der kører inde i browseren (Playwright: page.evaluate(auditLayout); WebKit: se scripts/webkit-audit.mjs).
 * Finder ting, der "sidder skævt":
 *  - viewbox:  tegningen i en SVG går ud over sin egen viewBox (bliver klippet eller stikker ud)
 *  - escape:   en SVG eller dens tegning stikker ud af kassen, den står i (fx bevis-kassen i feedback)
 *  - overlap:  to søskende-elementer i et kort ligger oven i hinanden
 *  - text:     tekst er bredere end sin knap/kasse
 *  - hscroll:  siden kan scrolles vandret
 *  - loose:    (kun info) tegningen fylder under 55 % af sin viewBox i en retning – spild af plads
 * Funktionen må ikke bruge noget uden for sin egen krop (den serialiseres til browseren).
 */
export function auditLayout() {
  const issues = []
  const TOL = 2
  const BOX = '.task-visual, .fb-proof, .hint-visual, .worked-visual, .choice, .viz-row-item, .order-card, .hint-card, .feedback, .worked, .task-response, .card, .gal-item, .game-card, .panel'
  const keyOf = (el) => el.closest('[data-key]')?.getAttribute('data-key') ?? location.hash
  const rect = (el) => el.getBoundingClientRect()
  const visible = (el) => {
    const r = rect(el)
    if (r.width === 0 && r.height === 0) return false
    const cs = getComputedStyle(el)
    return cs.visibility !== 'hidden' && cs.display !== 'none'
  }
  const describe = (el) => {
    const c = (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean).slice(0, 2).join('.')
    return el.tagName.toLowerCase() + (c ? '.' + c : '')
  }

  for (const svg of document.querySelectorAll('svg.viz')) {
    if (!visible(svg)) continue
    const key = keyOf(svg)
    const vb = svg.viewBox.baseVal
    // tegningens faktiske placering på skærmen: foreningen af alle "blade" (ikke grupper – en roteret gruppes
    // kasse er større end det, der faktisk tegnes)
    let u = null
    for (const leaf of svg.querySelectorAll('rect, path, circle, ellipse, line, polyline, polygon, text, image, use')) {
      if (leaf.closest('defs, clipPath, mask, pattern, marker, symbol')) continue
      if (leaf.getAttribute('fill') === 'transparent' && !leaf.getAttribute('stroke')) continue
      const r = rect(leaf)
      if (r.width === 0 && r.height === 0) continue
      u = u ? { l: Math.min(u.l, r.left), t: Math.min(u.t, r.top), r: Math.max(u.r, r.right), b: Math.max(u.b, r.bottom) } : { l: r.left, t: r.top, r: r.right, b: r.bottom }
    }
    const m = svg.getScreenCTM()
    if (u && m && vb && vb.width > 0) {
      const inv = m.inverse()
      const pt = (x, y) => new DOMPoint(x, y).matrixTransform(inv)
      const p1 = pt(u.l, u.t)
      const p2 = pt(u.r, u.b)
      const bb = { x: Math.min(p1.x, p2.x), y: Math.min(p1.y, p2.y), width: Math.abs(p2.x - p1.x), height: Math.abs(p2.y - p1.y) }
      const tol = Math.max(3, vb.width * 0.006)
      const over = { venstre: vb.x - bb.x, top: vb.y - bb.y, hoejre: bb.x + bb.width - (vb.x + vb.width), bund: bb.y + bb.height - (vb.y + vb.height) }
      const bad = Object.entries(over).filter(([, v]) => v > tol)
      if (bad.length) issues.push({ kind: 'viewbox', key, el: describe(svg), detail: bad.map(([k, v]) => `${k} +${Math.round(v)}`).join(', ') })
      const fw = bb.width / vb.width
      const fh = bb.height / vb.height
      if (fw < 0.55 || fh < 0.55) issues.push({ kind: 'loose', key, el: describe(svg), detail: `fylder ${Math.round(fw * 100)}% × ${Math.round(fh * 100)}%` })
    }
    const box = svg.parentElement?.closest(BOX)
    if (!box) continue
    const br = rect(box)
    const sr = rect(svg)
    const check = (what, r) => {
      const d = { venstre: br.left - r.l, top: br.top - r.t, hoejre: r.r - br.right, bund: r.b - br.bottom }
      const bad = Object.entries(d).filter(([, v]) => v > TOL)
      if (bad.length) issues.push({ kind: 'escape', key, el: `${describe(svg)} (${what}) i ${describe(box)}`, detail: bad.map(([k, v]) => `${k} +${Math.round(v)}px`).join(', ') })
    }
    check('element', { l: sr.left, t: sr.top, r: sr.right, b: sr.bottom })
    if (u) check('tegning', u)
  }

  // søskende der overlapper i kort
  for (const parent of document.querySelectorAll('.feedback, .task, .hint-card, .worked, .hint-step, .task-response, .end-card, .choices, .btn-row')) {
    if (!visible(parent)) continue
    const kids = [...parent.children].filter((c) => visible(c) && getComputedStyle(c).position !== 'absolute' && getComputedStyle(c).position !== 'fixed' && !c.classList.contains('sr-only'))
    for (let i = 0; i < kids.length; i++) {
      for (let j = i + 1; j < kids.length; j++) {
        const a = rect(kids[i])
        const b = rect(kids[j])
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left)
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
        if (ox > 4 && oy > 4) issues.push({ kind: 'overlap', key: keyOf(parent), el: `${describe(kids[i])} × ${describe(kids[j])} i ${describe(parent)}`, detail: `${Math.round(ox)}×${Math.round(oy)}px` })
      }
    }
  }

  // tekst der er bredere end sin kasse
  for (const el of document.querySelectorAll('.choice, .btn, .order-card, .chip, .fb-title, .prompt, .why-choice, .tile, .stop-label')) {
    if (!visible(el)) continue
    const cs = getComputedStyle(el)
    if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') continue
    if (el.scrollWidth > el.clientWidth + 2) issues.push({ kind: 'text', key: keyOf(el), el: describe(el), detail: `${el.scrollWidth} > ${el.clientWidth}px: "${(el.textContent ?? '').trim().slice(0, 40)}"` })
  }

  if (document.documentElement.scrollWidth > window.innerWidth + 1) {
    issues.push({ kind: 'hscroll', key: location.hash, el: 'html', detail: `${document.documentElement.scrollWidth} > ${window.innerWidth}px` })
  }
  return issues
}
