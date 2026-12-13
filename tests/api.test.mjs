import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { fixture, client, owner, buyer, other, order, login } from './helpers.mjs'

const suite = (name, run) =>
  test(name, async (t) => {
    const site = await fixture()
    t.after(site.close)
    await run(client(site.origin), client(site.origin), client(site.origin), site)
  })

suite(
  'anonymous catalog, strict origin, account roles and cookie rotation',
  async (guest, cook, _, site) => {
    assert.equal((await guest('GET', '/menu')).dishes.length, 8)
    assert.equal((await guest('GET', '/session')).user, null)
    await guest('GET', '/orders', undefined, 401)
    await guest('GET', '/manage', undefined, 401)
    await guest('POST', '/register', { ...buyer, role: 'admin' }, 400)
    await guest('POST', '/register', buyer, 403, { Origin: 'https://example.test' })
    await guest('POST', '/register', buyer, 403, { 'X-FoodRush': '' })
    await guest('POST', '/register', buyer, 415, { 'Content-Type': 'text/plain' })
    await guest('POST', '/register', { ...buyer, name: 'x'.repeat(34000) }, 413)
    await guest('POST', '/register', { ...buyer, email: 'a@b' }, 400)
    await guest('POST', '/register', { ...buyer, password: '🧪'.repeat(19) }, 400)
    await guest('POST', '/register', { ...buyer, password: 'x'.repeat(11) }, 400)
    const { user } = await guest('POST', '/register', { ...buyer, email: buyer.email.toUpperCase() })
    assert.deepEqual(user, { id: 2, role: 'customer', name: buyer.name, email: buyer.email })
    await guest('GET', '/manage', undefined, 403)
    await guest('PUT', '/store', {}, 403)
    await guest('POST', '/dishes', {}, 403)
    await guest('POST', '/login', login(owner), 409)
    await cook('POST', '/register', buyer, 409)
    await cook('POST', '/login', login(owner))
    await cook('POST', '/orders', order(), 403)
    const stale = { ...guest.state }
    await guest('GET', '/orders', undefined, 409, { Cookie: cook.state.token })
    await guest('POST', '/logout', {})
    await guest('POST', '/login', { ...login(buyer), password: randomUUID() }, 401)
    await guest('POST', '/login', login(buyer))
    assert.notEqual(guest.state.token, stale.token)
    await guest('GET', '/orders', undefined, 401, { Cookie: stale.token })
    await guest('GET', '/orders', undefined, 409, { 'X-Session': stale.proof })
    site.db.exec('UPDATE sessions SET expires=1')
    await guest('GET', '/orders', undefined, 401)
    const response = await fetch(site.origin + '/api/health')
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(response.headers.get('strict-transport-security'), null)
    assert.ok(!response.headers.get('content-security-policy').includes('upgrade-insecure-requests'))
    assert.equal(response.headers.get('referrer-policy'), 'same-origin')
    assert.equal((await fetch(site.origin + '/server/store.mjs')).status, 404)
  }
)

suite(
  'a lost reply and concurrent retries produce one order and one immutable ticket',
  async (a, b, cook) => {
    await cook('POST', '/login', login(owner))
    await a('POST', '/register', buyer)
    await b('POST', '/register', other)
    const data = order()
    await a('GET', '/attempts/' + data.attempt, undefined, 404)
    const first = await a('POST', '/orders', data, 201)
    assert.deepEqual(first, { id: 1, replay: false })
    const retries = await Promise.all(
      Array.from({ length: 4 }, () =>
        a('POST', '/orders', { ...data, items: [...data.items].reverse(), address: ' 14 Sample  Street' })
      )
    )
    assert.ok(retries.every((r) => r.id === first.id && r.replay))
    assert.equal((await a('POST', '/orders', { ...data, address: '7 Somewhere' }, 409)).error, 'REUSED')
    assert.equal((await a('GET', '/attempts/' + data.attempt)).id, first.id)
    await b('GET', '/attempts/' + data.attempt, undefined, 404)
    await cook('GET', '/attempts/' + data.attempt, undefined, 403)
    assert.equal((await b('GET', '/orders')).orders.length, 0)
    await b('PATCH', '/orders/1', { expected: 'pending', state: 'cancelled' }, 404)
    await a('PATCH', '/orders/1', { expected: 'pending', state: 'accepted' }, 403)
    const list = (await cook('GET', '/orders')).orders
    assert.equal(list.length, 1)
    assert.equal(list[0].total, 2850)
    assert.ok(!Object.hasOwn(list[0], 'fingerprint'))
    await cook('PATCH', '/orders/1', { expected: 'pending', state: 'preparing' }, 403)
    await cook('PATCH', '/orders/1', { expected: 'pending', state: 'accepted' })
    await cook('PATCH', '/orders/1', { expected: 'pending', state: 'accepted' }, 409)
    await a('PATCH', '/orders/1', { expected: 'accepted', state: 'cancelled' }, 403)
    await cook('PATCH', '/orders/1', { expected: 'accepted', state: 'preparing' })
    await cook('PATCH', '/orders/1', { expected: 'preparing', state: 'dispatched' })
    await cook('PATCH', '/orders/1', { expected: 'dispatched', state: 'cancelled' }, 409)
    assert.equal((await a('GET', '/orders')).orders.length, 0)
    const saved = (await a('GET', '/orders?filter=closed')).orders[0]
    assert.deepEqual(
      saved.events.map((e) => e.state),
      ['pending', 'accepted', 'preparing', 'dispatched']
    )
    const second = await b('POST', '/orders', data, 201)
    assert.notEqual(second.id, first.id)
    await b('PATCH', '/orders/2', { expected: 'pending', state: 'cancelled' })
    assert.equal((await b('GET', '/orders?filter=closed')).orders[0].state, 'cancelled')
  }
)

suite(
  'recompute, availability, price change, revision conflicts and historic amounts',
  async (a, cook) => {
    await a('POST', '/register', buyer)
    await cook('POST', '/login', login(owner))
    const before = order()
    await a('POST', '/orders', before, 201)
    const { store, dishes } = await cook('GET', '/manage')
    const { id, ...updated } = dishes[0]
    updated.active = false
    updated.price = 1
    updated.name = 'Mini burger'
    assert.equal((await cook('PUT', '/dishes/' + id, updated)).revision, 2)
    await cook('PUT', '/dishes/' + id, updated, 409)
    assert.equal((await a('GET', '/menu')).dishes.length, 7)
    assert.equal((await a('POST', '/orders', order(), 409)).error, 'OFFER')
    assert.equal((await a('POST', '/orders', before)).replay, true)
    assert.equal((await a('GET', '/orders')).orders[0].items[0].price, 1250)
    const { currency, ...settings } = store
    await cook('PUT', '/store', { ...settings, fee: 125 })
    await cook('PUT', '/store', settings, 409)
    await cook('PUT', '/store', { ...settings, revision: 2, fee: -1 }, 400)
    await cook('PUT', '/store', { ...settings, revision: 2, color: '#abc' }, 400)
    const { revision, ...fresh } = updated
    await cook('POST', '/dishes', { ...fresh, price: 0 }, 400)
    await cook('POST', '/dishes', { ...fresh, price: 1e12 }, 400)
    await cook('POST', '/dishes', { ...fresh, price: 999999999999 }, 201)
    const offer = { ...order(), items: [order().items[1]], total: 350 }
    await a('POST', '/orders', offer, 409)
    await a('POST', '/orders', { ...offer, fee: 125 }, 409)
    await a('POST', '/orders', { ...offer, fee: 125, total: 475 }, 201)
    await cook('PATCH', '/orders/2', { expected: 'pending', state: 'cancelled' })
  }
)

suite('strict line counts, price and identity checks plus pagination', async (a) => {
  await a('POST', '/register', buyer)
  const data = order()
  for (const mod of [
    { items: [] },
    { items: [data.items[0], data.items[0]] },
    { items: Array(51).fill(data.items[0]) },
    { items: [{ ...data.items[0], quantity: 101 }] },
    { address: ' ' },
    { attempt: '1' },
    { total: '2850' },
    { total: 1e12 },
    { fee: -1 },
    { currency: 'EUR' },
    { customer_id: 4 },
  ])
    await a('POST', '/orders', { ...data, ...mod }, 400)
  for (const mod of [{ total: 1 }, { currency: 'DOP' }, { items: [{ ...data.items[0], price: 1 }] }]) {
    await a('POST', '/orders', { ...data, ...mod }, 409)
  }
  for (let i = 0; i < 11; i++) await a('POST', '/orders', order(), 201)
  const page = await a('GET', '/orders?filter=open&page=1')
  assert.ok(page.more && page.orders.length === 10)
  assert.equal((await a('GET', '/orders?page=2')).orders.length, 1)
  await a('GET', '/orders?page=0', undefined, 400)
  await a('GET', '/orders?filter=broken', undefined, 400)
})

suite('auth limit counts malformed attempts', async (a) => {
  for (let i = 0; i < 30; i++) await a('POST', '/login', {}, 400)
  await a('POST', '/login', {}, 429)
})

suite('write and read budgets are enforced separately', async (a, _, __, site) => {
  await a('POST', '/register', buyer)
  for (let n = 0; n < 119; n++) await a('POST', '/orders', {}, 400)
  await a('POST', '/orders', {}, 429)
  await a('GET', '/orders')
  for (let n = 0; n < 778; n++) await a('GET', '/session')
  await a('GET', '/session', undefined, 429)
  assert.equal((await fetch(site.origin + '/api/health')).status, 200)
})
