import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { initialize, openStore } from '../server/store.mjs'
import { application } from '../server/http.mjs'

export const owner = { name: 'Riley', email: 'kitchen@example.test', password: randomUUID() }
export const buyer = { name: 'Alex Rivera', email: 'alex@example.test', password: randomUUID() }
export const other = { name: 'Sam', email: 'sam@example.test', password: randomUUID() }
export const login = ({ email, password }) => ({ email, password })
export const seed = { store: 'Pier Seven', currency: 'USD', owner, sample: true }
export const order = (attempt = randomUUID()) => ({
  attempt,
  address: '14 Sample Street',
  currency: 'USD',
  fee: 0,
  total: 2850,
  items: [
    { id: 1, name: 'Dockside double', quantity: 2, price: 1250 },
    { id: 7, name: 'Pink lemonade', quantity: 1, price: 350 },
  ],
})

export async function serve(db, options = {}) {
  const server = application(db, options).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  return {
    origin,
    db,
    async close() {
      await new Promise((resolve) => {
        server.close(resolve)
        server.closeAllConnections()
      })
      db.close()
    },
  }
}

export async function fixture(options = {}) {
  const root = mkdtempSync(join(tmpdir(), 'foodrush-'))
  const previous = process.env.FOODRUSH_LITE_HOME
  process.env.FOODRUSH_LITE_HOME = join(root, 'site')
  try {
    await initialize({ ...seed, ...options })
    const host = await serve(openStore())
    return {
      ...host,
      root,
      async close() {
        await host.close()
        if (previous === undefined) delete process.env.FOODRUSH_LITE_HOME
        else process.env.FOODRUSH_LITE_HOME = previous
        rmSync(root, { recursive: true, force: true })
      },
    }
  } catch (error) {
    rmSync(root, { recursive: true, force: true })
    throw error
  }
}

export function client(origin) {
  const state = { token: '', proof: '' }
  async function request(method, path, body, expected = 200, extra = {}) {
    const response = await fetch(origin + '/api' + path, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: {
        'X-FoodRush': 'Lite',
        'X-Session': state.proof,
        Origin: origin,
        Cookie: state.token,
        'Content-Type': 'application/json',
        ...extra,
      },
    })
    const data = await response.json()
    assert.equal(response.status, expected, method + ' ' + path + ' · ' + (data.error || response.status))
    const cookie = response.headers.get('set-cookie')
    if (cookie) {
      assert.match(cookie, /HttpOnly/i)
      assert.match(cookie, /SameSite=Lax/i)
      state.token = cookie.split(';')[0]
    }
    if (Object.hasOwn(data, 'proof')) state.proof = data.proof
    return data
  }
  return Object.assign(request, { state })
}
