/** Test-krog: kun når localStorage['laeringsbasen:e2e'] === '1' (sættes af Playwright). Påvirker aldrig almindelig brug. */
export const E2E: boolean = (() => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('laeringsbasen:e2e') === '1'
  } catch {
    return false
  }
})()
