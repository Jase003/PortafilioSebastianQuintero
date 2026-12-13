// QA · Cliente CDP mínimo sobre WebSocket nativo de Node (sin dependencias nuevas).
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export function launchChrome(port) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-chrome-'))
  const proc = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${dir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-sync',
      '--mute-audio',
      '--window-size=1440,900',
      'about:blank',
    ],
    { stdio: 'ignore' },
  )
  return { proc, dir }
}

export async function waitForChrome(port, timeout = 30000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`)
      if (res.ok) return res.json()
    } catch {
      // arrancando
    }
    await sleep(150)
  }
  throw new Error('Chrome no respondió')
}

export class Session {
  constructor(ws) {
    this.ws = ws
    this.id = 0
    this.pending = new Map()
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)
      }
    })
  }

  static async connect(port) {
    const { webSocketDebuggerUrl } = await waitForChrome(port)
    const ws = new WebSocket(webSocketDebuggerUrl)
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true })
      ws.addEventListener('error', reject, { once: true })
    })
    return new Session(ws)
  }

  send(method, params = {}, sessionId) {
    const id = ++this.id
    const payload = { id, method, params }
    if (sessionId) payload.sessionId = sessionId
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify(payload))
    })
  }

  async newPage() {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true })
    await this.send('Page.enable', {}, sessionId)
    await this.send('Runtime.enable', {}, sessionId)
    return sessionId
  }
}

export async function evaluate(session, page, expression, awaitPromise = false) {
  const result = await session.send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true, userGesture: true }, page)
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text)
  return result.result.value
}

export async function goto(session, page, url) {
  await session.send('Page.navigate', { url }, page)
  const start = Date.now()
  while (Date.now() - start < 30000) {
    const state = await evaluate(session, page, 'document.readyState')
    if (state === 'complete') break
    await sleep(80)
  }
  await evaluate(session, page, 'document.fonts.ready.then(() => true)', true)
  await sleep(100)
}
