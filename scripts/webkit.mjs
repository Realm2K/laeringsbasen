/**
 * Minimal WebDriver-klient til WebKitGTK (Safari-motoren) – bruges til at tjekke layout i WebKit,
 * fordi Playwrights egen WebKit ikke kan hentes i alle miljøer.
 * Kræver: apt-get install webkit2gtk-driver xvfb; Xvfb :99 &; DISPLAY=:99 WebKitWebDriver --port=4444 &
 * Brug: import { session } from './webkit.mjs'
 */
const WD = process.env.WD_URL ?? 'http://localhost:4444'

async function call(method, path, body) {
  const res = await fetch(WD + path, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  const json = await res.json()
  if (json.value && json.value.error) throw new Error(`${json.value.error}: ${json.value.message}`)
  return json.value
}

export async function session({ width = 1024, height = 768 } = {}) {
  const s = await call('POST', '/session', {
    capabilities: {
      alwaysMatch: {
        browserName: 'MiniBrowser',
        'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] },
      },
    },
  }).catch(async () =>
    call('POST', '/session', {
      capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } },
    }),
  )
  const id = s.sessionId
  const p = `/session/${id}`
  await call('POST', `${p}/window/rect`, { width, height }).catch(() => {})
  return {
    id,
    go: (url) => call('POST', `${p}/url`, { url }),
    exec: (script, args = []) => call('POST', `${p}/execute/sync`, { script, args }),
    execAsync: (script, args = []) => call('POST', `${p}/execute/async`, { script, args }),
    shot: async (file) => {
      const b64 = await call('GET', `${p}/screenshot`)
      const fs = await import('node:fs')
      fs.writeFileSync(file, Buffer.from(b64, 'base64'))
    },
    elShot: async (css, file) => {
      const el = await call('POST', `${p}/element`, { using: 'css selector', value: css })
      const eid = Object.values(el)[0]
      const b64 = await call('GET', `${p}/element/${eid}/screenshot`)
      const fs = await import('node:fs')
      fs.writeFileSync(file, Buffer.from(b64, 'base64'))
    },
    rect: () => call('GET', `${p}/window/rect`),
    close: () => call('DELETE', p),
  }
}
