import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { randomBytes, createHash } from 'node:crypto'
import { compare, hash, hashSync } from 'bcryptjs'
import { fileURLToPath } from 'node:url'
import { check, settings, account, dish, id, Problem } from './validation.mjs'
import { transaction, menu } from './store.mjs'
import { place, findAttempt, list, transition } from './orders.mjs'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const dummy = hashSync(randomBytes(32).toString('hex'), 11)
const digest = (value) => createHash('sha256').update(value).digest('hex')
const lifetime = 12 * 60 * 60 * 1000
const quota = (limit) =>
  rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'RATE' },
  })

export function application(db, { archive = false, origin = '' } = {}) {
  const app = express()
  const secure = Boolean(origin)
  if (secure) {
    const url = new URL(origin)
    check(!archive && url.protocol === 'https:' && origin === url.origin, 'ORIGIN')
  }
  app.disable('x-powered-by')
  app.disable('etag')
  app.use(
    helmet({
      strictTransportSecurity: secure,
      referrerPolicy: { policy: 'same-origin' },
      contentSecurityPolicy: {
        directives: {
          'default-src': ["'self'"],
          'style-src': ["'self'"],
          'script-src': ["'self'"],
          'img-src': ["'self'"],
          'font-src': ["'self'"],
          'connect-src': ["'self'"],
          'object-src': ["'none'"],
          'base-uri': ["'none'"],
          'frame-ancestors': ["'none'"],
          'form-action': ["'self'"],
          'upgrade-insecure-requests': secure ? [] : null,
        },
      },
    })
  )
  app.use((req, res, next) => {
    const expected = origin || 'http://127.0.0.1:' + req.socket.localPort
    check(req.headers.host === new URL(expected).host, 'ORIGIN', 403)
    res.locals.origin = expected
    res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    next()
  })

  const sessions = archive ? new Map() : null
  function save(token, owner) {
    const now = Date.now()
    const key = digest(token)
    if (archive) {
      for (const [k, v] of sessions) if (v.expires <= now) sessions.delete(k)
      sessions.set(key, { owner, expires: now + lifetime })
    } else {
      db.prepare('DELETE FROM sessions WHERE expires<=?').run(now)
      db.prepare('INSERT INTO sessions (digest,account_id,expires) VALUES (?,?,?)').run(
        key,
        owner,
        now + lifetime
      )
    }
  }
  function identify(token) {
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return null
    const key = digest(token)
    const entry = archive
      ? sessions.get(key)
      : db.prepare('SELECT account_id owner,expires FROM sessions WHERE digest=?').get(key)
    if (!entry || entry.expires <= Date.now()) return null
    return db.prepare('SELECT id,role,name,email FROM accounts WHERE id=?').get(entry.owner)
  }
  const cookieName = (req) =>
    secure
      ? '__Host-foodrush-lite'
      : 'foodrush-' + (archive ? 'archive-' : 'lite-') + req.socket.localPort
  const cookieOptions = { path: '/', secure, httpOnly: true, sameSite: 'lax' }
  function session(res, token) {
    const user = identify(token)
    return res.json({ user, archive, proof: user ? digest('session:' + token) : '' })
  }
  const api = express.Router({ strict: true, caseSensitive: true })
  app.use('/api', api)
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  api.get('/health', (_req, res) => res.json({ ok: true }))
  const auth = quota(30)
  const writes = quota(120)
  api.use(quota(900))
  api.use((req, res, next) => {
    check(req.get('X-FoodRush') === 'Lite', 'ORIGIN', 403)
    const name = cookieName(req) + '='
    req.token = req
      .get('Cookie')
      ?.split(';')
      .map((k) => k.trim())
      .find((k) => k.startsWith(name))
      ?.slice(name.length)
    req.user = identify(req.token)
    if (req.method === 'GET' || req.method === 'HEAD') return next()
    check(req.get('Origin') === res.locals.origin, 'ORIGIN', 403)
    check(req.is('application/json'), 'JSON', 415)
    if (archive) check(['/login', '/logout'].includes(req.path), 'ARCHIVE', 403)
    return writes(req, res, next)
  })
  api.use(express.json({ limit: '32kb', inflate: false }))
  api.get('/session', (req, res) => session(res, req.token))
  api.get('/menu', (_req, res) => res.json(menu(db)))
  api.post(['/login', '/register'], auth, async (req, res) => {
    check(!req.user, 'SESSION_CHANGED', 409)
    const login = req.path === '/login'
    const data = account(req.body, login)
    const token = randomBytes(32).toString('hex')
    if (login) {
      const row = db.prepare('SELECT id,password_hash FROM accounts WHERE email=?').get(data.email)
      const matches = await compare(data.password, row?.password_hash || dummy)
      check(matches && row, 'CREDENTIALS', 401)
      save(token, row.id)
    } else {
      check(!archive, 'ARCHIVE', 403)
      const value = await hash(data.password, 11)
      transaction(db, () => {
        const created = db
          .prepare(
            `INSERT INTO accounts (role,name,email,password_hash)
          VALUES ('customer',?,?,?) ON CONFLICT(email) DO NOTHING`
          )
          .run(data.name, data.email, value)
        check(created.changes, 'UNAVAILABLE', 409)
        save(token, created.lastInsertRowid)
      })
    }
    res.cookie(cookieName(req), token, { ...cookieOptions, maxAge: lifetime })
    session(res, token)
  })
  api.use((req, _res, next) => {
    check(req.user, 'LOGIN', 401)
    check(req.get('X-Session') === digest('session:' + req.token), 'SESSION_CHANGED', 409)
    next()
  })
  api.post('/logout', (req, res) => {
    check(req.body && !Array.isArray(req.body) && Object.keys(req.body).length === 0)
    if (archive) sessions.delete(digest(req.token))
    else db.prepare('DELETE FROM sessions WHERE digest=?').run(digest(req.token))
    res.clearCookie(cookieName(req), cookieOptions)
    session(res, null)
  })
  api.get('/orders', (req, res) => res.json(list(db, req.user, req.query)))
  api.get('/attempts/:key', (req, res) => res.json(findAttempt(db, req.user, req.params.key)))
  api.post('/orders', (req, res) => {
    const result = place(db, req.user, req.body)
    res.status(result.replay ? 200 : 201).json(result)
  })
  api.patch('/orders/:id', (req, res) => res.json(transition(db, req.user, id(req.params.id), req.body)))
  api.use((req, _res, next) => {
    check(req.user.role === 'admin', 'FORBIDDEN', 403)
    next()
  })
  api.get('/manage', (_req, res) => res.json(menu(db, true)))
  api.put('/store', (req, res) => {
    const args = settings(req.body)
    const result = db
      .prepare(
        `UPDATE store SET name=?,contact=?,color=?,fee=?,revision=revision+1
      WHERE revision=? RETURNING name,contact,color,currency,fee,revision`
      )
      .get(...args)
    check(result, 'STALE', 409)
    res.json(result)
  })
  api.post('/dishes', (req, res) => {
    const result = db
      .prepare(
        `INSERT INTO dishes (name,description,price,art,active)
      VALUES (?,?,?,?,?) RETURNING *`
      )
      .get(...dish(req.body))
    res.status(201).json({ ...result, active: Boolean(result.active) })
  })
  api.put('/dishes/:id', (req, res) => {
    const result = db
      .prepare(
        `UPDATE dishes SET name=?,description=?,price=?,art=?,active=?,revision=revision+1
      WHERE revision=? AND id=? RETURNING *`
      )
      .get(...dish(req.body, true), id(req.params.id))
    check(result, 'STALE', 409)
    res.json({ ...result, active: Boolean(result.active) })
  })
  api.use((_req, res) => res.status(404).json({ error: 'NOT_FOUND' }))
  app.use(express.static(dist, { dotfiles: 'deny', redirect: false, etag: false, maxAge: 0 }))
  app.use((_req, res) => res.status(404).type('text/plain').send('Not found'))
  app.use((error, _req, res, _next) => {
    if (error instanceof Problem) return res.status(error.status).json({ error: error.message })
    if (error.status >= 400 && error.status <= 499)
      return res.status(error.status).json({ error: 'INVALID' })
    console.error('Request failed. Check local storage and server health.')
    res.status(500).json({ error: 'SERVER' })
  })
  return app
}
