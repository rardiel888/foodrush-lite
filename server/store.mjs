import { DatabaseSync, backup } from 'node:sqlite'
import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  linkSync,
  rmSync,
  openSync,
  closeSync,
  realpathSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hash } from 'bcryptjs'
import { account, check, dish, text } from './validation.mjs'
import { samples } from '../scripts/sample.mjs'

const repository = realpathSync(fileURLToPath(new URL('../', import.meta.url)))
const schema = readFileSync(new URL('schema.sql', import.meta.url), 'utf8')
const privatePath = (p) => p !== repository && !p.startsWith(repository + '/')
const posix = process.platform !== 'win32'

function directory(dir, create = false) {
  check(isAbsolute(dir) && privatePath(resolve(dir)), 'PRIVATE_PATH')
  if (create) mkdirSync(dir, { mode: 0o700, recursive: true })
  const info = lstatSync(dir)
  check(info.isDirectory() && privatePath(realpathSync(dir)), 'PRIVATE_PATH')
  if (posix) check(info.uid === process.getuid() && !(info.mode & 0o077), 'PRIVATE_PERMISSIONS')
}

export function filePath(create = false) {
  const home = process.env.FOODRUSH_LITE_HOME || join(homedir(), '.foodrush-lite')
  directory(home, create)
  return join(home, 'store.sqlite')
}

export function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    check(!result?.then, 'ASYNC_TRANSACTION')
    db.exec('COMMIT')
    return result
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK')
    throw error
  }
}

function connect(path, readOnly) {
  const db = new DatabaseSync(path, { readOnly, timeout: 5000, enableForeignKeyConstraints: true })
  db.exec('PRAGMA trusted_schema = OFF; PRAGMA secure_delete = ON')
  if (readOnly) db.exec('PRAGMA query_only = ON')
  return db
}

function verify(db, snapshot) {
  check(
    db.prepare('PRAGMA application_id').get().application_id === 1179798577 &&
      db.prepare('PRAGMA user_version').get().user_version === 1,
    'FORMAT'
  )
  check(
    db.prepare('PRAGMA integrity_check').get().integrity_check === 'ok' &&
      !db.prepare('PRAGMA foreign_key_check').get(),
    'CORRUPT'
  )
  check(
    db.prepare('SELECT id FROM store WHERE id = 1').get() &&
      db.prepare("SELECT count(*) n FROM accounts WHERE role='admin'").get().n === 1,
    'FORMAT'
  )
  if (snapshot) check(!db.prepare('SELECT 1 FROM sessions LIMIT 1').get(), 'LIVE_SESSIONS')
}

export function openStore(path = filePath(), snapshot = false) {
  directory(dirname(path))
  const info = lstatSync(path)
  check(info.isFile() && info.nlink === 1, 'PRIVATE_PATH')
  if (posix) check(info.uid === process.getuid() && !(info.mode & 0o077), 'PRIVATE_PERMISSIONS')
  const db = connect(path, snapshot)
  try {
    verify(db, snapshot)
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

// Build in a sibling directory. A hard link publishes the complete DB only if the
// requested name does not exist. Other attempts can never replace an active file.
async function publish(path, build) {
  check(isAbsolute(path), 'PRIVATE_PATH')
  const parent = dirname(path)
  directory(parent)
  const temp = mkdtempSync(join(parent, '.foodrush-'))
  try {
    const work = join(temp, 'new.sqlite')
    closeSync(openSync(work, 'wx', 0o600))
    await build(work)
    openStore(work, true).close()
    linkSync(work, path)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

export async function initialize({ store, currency, owner, sample = false }) {
  const name = text(store, 70)
  const user = account(owner)
  check(['USD', 'DOP'].includes(currency), 'CURRENCY')
  const passwordHash = await hash(user.password, 11)
  await publish(filePath(true), (path) => {
    const db = connect(path, false)
    try {
      transaction(db, () => {
        db.exec(schema)
        db.prepare(
          "INSERT INTO store (id,name,color,contact,currency,fee) VALUES (1,?,'#ffbe33','',?,0)"
        ).run(name, currency)
        db.prepare("INSERT INTO accounts (role,name,email,password_hash) VALUES ('admin',?,?,?)").run(
          user.name,
          user.email,
          passwordHash
        )
        if (sample) {
          const add = db.prepare(
            'INSERT INTO dishes (name,description,price,art,active) VALUES (?,?,?,?,?)'
          )
          for (const row of samples(currency)) add.run(...dish(row))
        }
      })
    } finally {
      db.close()
    }
  })
}

export async function copyStore(path, restore = false) {
  check(typeof path === 'string' && isAbsolute(path), 'PRIVATE_PATH')
  const source = restore ? openStore(path, true) : openStore()
  try {
    await publish(restore ? filePath(true) : path, async (work) => {
      await backup(source, work)
      const copy = connect(work, false)
      try {
        copy.exec('DELETE FROM sessions; VACUUM')
      } finally {
        copy.close()
      }
    })
  } finally {
    source.close()
  }
}

export function menu(db, all = false) {
  const store = { ...db.prepare('SELECT name,color,contact,fee,currency,revision FROM store').get() }
  const rows = db.prepare('SELECT * FROM dishes' + (all ? '' : ' WHERE active=1') + ' ORDER BY id').all()
  return { store, dishes: rows.map((row) => ({ ...row, active: Boolean(row.active) })) }
}
