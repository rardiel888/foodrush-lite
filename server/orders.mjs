import { createHash } from 'node:crypto'
import { transaction } from './store.mjs'
import { check, integer, text, exact, uuid, id, limit } from './validation.mjs'

function quote(data) {
  exact(data, 'attempt address currency fee total items')
  const attempt = uuid(data.attempt)
  const address = text(data.address, 255)
  check(['USD', 'DOP'].includes(data.currency))
  const total = integer(data.total, 1, limit)
  const fee = integer(data.fee, 0, limit)
  check(Array.isArray(data.items) && data.items.length && data.items.length <= 50)
  const items = data.items
    .map((row) => {
      exact(row, 'id quantity name price')
      return {
        id: integer(row.id),
        quantity: integer(row.quantity, 1, 100),
        name: text(row.name, 80),
        price: integer(row.price, 1, limit),
      }
    })
    .sort((a, b) => a.id - b.id)
  check(new Set(items.map((row) => row.id)).size === items.length)
  const payload = { address, currency: data.currency, fee, total, items }
  const fingerprint = createHash('sha256').update(JSON.stringify(payload)).digest('hex')
  return { ...payload, attempt, fingerprint }
}

function record(db, order, state, actor, time) {
  db.prepare('INSERT INTO events (order_id,state,actor_id,changed) VALUES (?,?,?,?)').run(
    order,
    state,
    actor,
    time
  )
}

export function place(db, user, data) {
  check(user.role === 'customer', 'FORBIDDEN', 403)
  const order = quote(data)
  return transaction(db, () => {
    const saved = db
      .prepare('SELECT id,fingerprint FROM orders WHERE customer_id=? AND request_id=?')
      .get(user.id, order.attempt)
    if (saved) {
      check(saved.fingerprint === order.fingerprint, 'REUSED', 409)
      return { id: saved.id, replay: true }
    }
    const store = db.prepare('SELECT fee,currency FROM store').get()
    const current = db.prepare('SELECT price,name FROM dishes WHERE id=? AND active=1')
    check(store.currency === order.currency && store.fee === order.fee, 'OFFER', 409)
    let total = store.fee
    for (const row of order.items) {
      const offer = current.get(row.id)
      check(offer && offer.name === row.name && offer.price === row.price, 'OFFER', 409)
      total = integer(total + row.quantity * offer.price, 1, limit)
    }
    check(total === order.total, 'OFFER', 409)
    const now = Date.now()
    const result = db
      .prepare(
        `INSERT INTO orders
      (customer_id,request_id,fingerprint,created,address,state,total,fee)
      VALUES (?,?,?,?,?,'pending',?,?)`
      )
      .run(user.id, order.attempt, order.fingerprint, now, order.address, total, store.fee)
    const key = result.lastInsertRowid
    const add = db.prepare('INSERT INTO items (order_id,dish_id,name,price,quantity) VALUES (?,?,?,?,?)')
    for (const row of order.items) add.run(key, row.id, row.name, row.price, row.quantity)
    record(db, key, 'pending', user.id, now)
    return { id: key, replay: false }
  })
}

export function findAttempt(db, user, key) {
  check(user.role === 'customer', 'FORBIDDEN', 403)
  const entry = db
    .prepare('SELECT id,state FROM orders WHERE customer_id=? AND request_id=?')
    .get(user.id, uuid(key))
  check(entry, 'NOT_FOUND', 404)
  return entry
}

export function list(db, user, query) {
  const page = id(query.page ?? '1')
  const filter = query.filter ?? 'open'
  check(['open', 'closed'].includes(filter))
  const where = ['o.state ' + (filter === 'open' ? 'NOT ' : '') + "IN ('dispatched','cancelled')"]
  const args = []
  if (user.role === 'customer') {
    where.push('o.customer_id = ?')
    args.push(user.id)
  }
  const sort = user.role === 'admin' && filter === 'open' ? 'ASC' : 'DESC'
  const rows = db
    .prepare(
      `SELECT o.id,o.state,o.created,o.address,o.total,o.fee,a.name customer,a.email
    FROM orders o JOIN accounts a ON o.customer_id=a.id
    WHERE ${where.join(' AND ')} ORDER BY o.id ${sort} LIMIT 11 OFFSET ?`
    )
    .all(...args, (page - 1) * 10)
  const lines = db.prepare('SELECT name,price,quantity FROM items WHERE order_id=? ORDER BY dish_id')
  const events = db.prepare('SELECT state,changed FROM events WHERE order_id=? ORDER BY id')
  return {
    page,
    more: rows.length > 10,
    orders: rows
      .slice(0, 10)
      .map((row) => ({ ...row, items: lines.all(row.id), events: events.all(row.id) })),
  }
}

export function transition(db, user, key, data) {
  exact(data, 'expected state')
  const { expected, state } = data
  check(typeof expected === 'string' && typeof state === 'string')
  return transaction(db, () => {
    const current = db.prepare('SELECT state,customer_id FROM orders WHERE id=?').get(key)
    const admin = user.role === 'admin'
    check(current && (admin || current.customer_id === user.id), 'NOT_FOUND', 404)
    check(current.state === expected, 'STALE', 409)
    const next = { pending: 'accepted', accepted: 'preparing', preparing: 'dispatched' }
    check(Object.hasOwn(next, expected), 'CLOSED', 409)
    const allowed = admin
      ? state === 'cancelled' || state === next[expected]
      : state === 'cancelled' && expected === 'pending'
    check(allowed, 'FORBIDDEN', 403)
    db.prepare('UPDATE orders SET state=? WHERE id=?').run(state, key)
    record(db, key, state, user.id, Date.now())
    return { id: key, state }
  })
}
