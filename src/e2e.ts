/** Test-krog: kun når localStorage['laeringsbasen:e2e'] === '1' (sættes af Playwright). Påvirker aldrig almindelig brug. */
export const E2E: boolean = (() => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('laeringsbasen:e2e') === '1'
  } catch {
    return false
  }
})()

/** Test-krog: tving en bestemt aktivitet (og evt. niveau) i runder – kun når E2E er slået til. Bruges til screenshots af nye opgavetyper. */
export const E2E_FORCE: { act: string | null; level: number | null } = (() => {
  if (!E2E) return { act: null, level: null }
  try {
    const act = localStorage.getItem('laeringsbasen:e2e-act')
    const lvl = Number(localStorage.getItem('laeringsbasen:e2e-level'))
    return { act: act || null, level: lvl > 0 ? lvl : null }
  } catch {
    return { act: null, level: null }
  }
})()
