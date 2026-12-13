import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { initialize, copyStore, openStore, menu, filePath, transaction } from '../server/store.mjs'
import { fixture, seed, client, serve, owner, login, buyer, order } from './helpers.mjs'

const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
test('blank restaurant, DOP, permissions and setup refuses a reset', async (t) => {
  const site = await fixture({ sample: false, currency: 'DOP' })
  t.after(site.close)
  const path = filePath()
  const original = hash(path)
  if (process.platform !== 'win32') {
    assert.equal(statSync(path).mode & 0o777, 0o600)
    assert.equal(statSync(process.env.FOODRUSH_LITE_HOME).mode & 0o777, 0o700)
  }
  await assert.rejects(initialize(seed), { code: 'EEXIST' })
  assert.equal(hash(path), original)
  const data = menu(site.db)
  assert.equal(data.store.currency, 'DOP')
  assert.equal(data.dishes.length, 0)
  assert.throws(() =>
    transaction(site.db, () => {
      site.db.exec('UPDATE store SET fee=20')
      throw new Error('rollback')
    })
  )
  assert.equal(menu(site.db).store.fee, 0)
  await assert.rejects(copyStore('relative.sqlite'))
})

test('verified snapshot strips sessions and supports archive login, restore and subsequent writes', async (t) => {
  const site = await fixture()
  t.after(site.close)
  const path = join(site.root, 'backup.sqlite')
  const user = client(site.origin)
  await user('POST', '/register', buyer)
  await user('POST', '/orders', order(), 201)
  await user('PATCH', '/orders/1', { expected: 'pending', state: 'cancelled' })
  await copyStore(path)
  const before = hash(path)
  await assert.rejects(copyStore(path), { code: 'EEXIST' })
  await assert.rejects(copyStore(path, true), { code: 'EEXIST' })
  assert.equal(site.db.prepare('SELECT count(*) n FROM sessions').get().n, 1)
  const snapshot = openStore(path, true)
  assert.equal(snapshot.prepare('SELECT count(*) n FROM sessions').get().n, 0)
  assert.throws(() => snapshot.exec('DELETE FROM events'))
  const archive = await serve(snapshot, { archive: true })
  try {
    const a = client(archive.origin)
    assert.equal((await a('GET', '/session')).archive, true)
    await a('POST', '/register', buyer, 403)
    await a('POST', '/login', login(buyer))
    assert.equal((await a('GET', '/orders?filter=closed')).orders[0].total, 2850)
    await a('POST', '/orders', order(), 403)
    await a('POST', '/logout', {})
    await a('POST', '/login', login(owner))
    await a('PATCH', '/orders/1', { expected: 'pending', state: 'cancelled' }, 403)
    await a('PUT', '/store', {}, 403)
    await a('POST', '/dishes', {}, 403)
  } finally {
    await archive.close()
  }
  assert.equal(hash(path), before)
  process.env.FOODRUSH_LITE_HOME = join(site.root, 'restored')
  const invalid = join(site.root, 'broken.sqlite')
  writeFileSync(invalid, 'invalid snapshot', { mode: 0o600 })
  await assert.rejects(copyStore(invalid, true))
  await copyStore(path, true)
  const restored = await serve(openStore())
  try {
    const session = client(restored.origin)
    assert.equal((await session('GET', '/session')).user, null)
    await session('POST', '/login', login(buyer))
    assert.equal((await session('GET', '/orders?filter=closed')).orders[0].state, 'cancelled')
    await session('POST', '/orders', order(), 201)
  } finally {
    await restored.close()
  }
  assert.equal(hash(path), before)
})
