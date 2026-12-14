/** Registrér service worker (genereret af vite-plugin-pwa). Fejler stille, hvis det ikke er muligt. */
export function registerSW(): void {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {
      /* offline-funktion ikke tilgængelig – siden virker stadig */
    })
  })
}
