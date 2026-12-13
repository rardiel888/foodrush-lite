// One-way import into a trusted, freshly installed, licensed FoodRush 1.0.0.
// Run as the installation's unprivileged owner. See docs/UPGRADE.md first.
import { createHash } from 'node:crypto'
import { createReadStream, readFileSync, lstatSync, realpathSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { createRequire } from 'node:module'
import { openStore, menu } from '../server/store.mjs'
import { check, settings, dish, account, Problem } from '../server/validation.mjs'

const schema = '9a524242bf250f4462b5196e409bdeef4c381f41903b7f36ac3e30cf4ffcd7c1'
const connector = '9d2cc7f377ee947d5d63bb6e2afdca4107dafb2e5ce8b26b02971311c753956b'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
async function fileHash(name) {
  const digest = createHash('sha256')
  for await (const block of createReadStream(name)) digest.update(block)
  return digest.digest('hex')
}
function checkDirectory(dir, mask) {
  check(dir && isAbsolute(dir) && realpathSync(dir) === dir, 'PATH')
  const info = lstatSync(dir)
  check(info.isDirectory() && info.uid === process.getuid() && (info.mode & mask) === 0, 'PATH')
}
function loadBackend(dir) {
  checkDirectory(dir, 0o022)
  checkDirectory(process.env.FOODRUSH_HOME, 0o077)
  const meta = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  const entry = join(dir, 'config/database.js')
  check(
    meta.name === 'restaurant-delivery-backend' &&
      meta.version === '1.0.0' &&
      hash(readFileSync(join(dir, 'migrations/001-inicial.sql'))) === schema &&
      hash(readFileSync(entry)) === connector,
    'VERSION'
  )
  return createRequire(import.meta.url)(entry)
}
function decimal(n) {
  return Math.floor(n / 100) + '.' + String(n % 100).padStart(2, '0')
}
function extract(db) {
  check(
    !db.prepare("SELECT 1 FROM orders WHERE state NOT IN ('dispatched','cancelled') LIMIT 1").get(),
    'OPEN'
  )
  const { store, dishes } = menu(db, true)
  const { currency, ...data } = store
  settings(data)
  for (const { id, ...row } of dishes) dish(row, true)
  const accounts = db.prepare('SELECT name,email,password_hash,role FROM accounts ORDER BY id').all()
  for (const row of accounts) {
    check(/^\$2[aby]\$11\$[./A-Za-z0-9]{53}$/.test(row.password_hash), 'ACCOUNT')
    const normalized = account({ name: row.name, email: row.email, password: row.password_hash })
    check(row.name === normalized.name && row.email === normalized.email, 'ACCOUNT')
  }
  return { store, dishes, accounts, historic: db.prepare('SELECT count(*) n FROM orders').get().n }
}

async function checkTarget(q, source, fileDigest) {
  const stamp = await q.one(`SELECT id,version,huella,moneda,modo,ejemplos,current_database() db,
    current_user actor,current_setting('port') port,inet_server_addr() IS NULL local,
    current_setting('server_version_num')::int ver FROM public.instalacion WHERE singleton`)
  check(
    stamp.local &&
      Math.floor(stamp.ver / 10000) === 16 &&
      stamp.version === 1 &&
      stamp.huella === schema &&
      stamp.modo === 'normal' &&
      !stamp.ejemplos,
    'VERSION'
  )
  check(stamp.moneda === source.store.currency, 'CURRENCY')
  const fresh = await q.one(`SELECT
    (SELECT count(*) FROM public.tenants) = 1 AND
    EXISTS(SELECT 1 FROM public.tenants WHERE id=1 AND activo) AND
    (SELECT count(*) FROM public.tenantsettings) = 1 AND
    (SELECT count(*) FROM public.usuarios) = 1 AND
    NOT EXISTS(SELECT 1 FROM public.productos) AND
    NOT EXISTS(SELECT 1 FROM public.pedidos) AND
    NOT EXISTS(SELECT 1 FROM public.sesiones) AS ready`)
  check(fresh.ready, 'NOT_EMPTY')
  const owner = await q.one(
    "SELECT id,correo FROM public.usuarios WHERE tenant_id=1 AND rol='owner' AND activo"
  )
  check(owner, 'NOT_EMPTY')
  check(!source.accounts.some((row) => row.email === owner.correo), 'OVERLAP')
  return hash(
    JSON.stringify([stamp.id, stamp.db, stamp.actor, stamp.port, owner.id, owner.correo, fileDigest])
  )
}

async function transfer(q, { store, dishes, accounts }) {
  const tenant = await q.one('INSERT INTO public.tenants DEFAULT VALUES RETURNING id')
  check(tenant.id > 1, 'VERIFY')
  const config = await q.one(
    `INSERT INTO public.tenantsettings (tenant_id,nombre,color,contacto,tarifa)
    VALUES ($1,$2,$3,$4,$5) RETURNING nombre,color,contacto,tarifa::text fee`,
    [tenant.id, store.name, store.color, store.contact, decimal(store.fee)]
  )
  check(
    config.nombre === store.name &&
      config.color === store.color &&
      config.contacto === store.contact &&
      config.fee === decimal(store.fee),
    'VERIFY'
  )
  for (const row of accounts) {
    const scope = row.role === 'admin' ? tenant.id : 1
    const saved = await q.one(
      `INSERT INTO public.usuarios (tenant_id,nombre,correo,contrasena,rol)
      VALUES ($1,$2,$3,$4,$5) RETURNING tenant_id,nombre,correo,rol,activo,contrasena=$4 AS matches`,
      [scope, row.name, row.email, row.password_hash, row.role]
    )
    check(
      saved.tenant_id === scope &&
        saved.nombre === row.name &&
        saved.correo === row.email &&
        saved.rol === row.role &&
        saved.activo &&
        saved.matches,
      'VERIFY'
    )
  }
  for (const row of dishes) {
    const price = decimal(row.price)
    const saved = await q.one(
      `INSERT INTO public.productos (tenant_id,nombre,descripcion,precio,arte,activo)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING tenant_id,nombre,descripcion,precio::text price,arte,activo`,
      [tenant.id, row.name, row.description, price, row.art, row.active]
    )
    check(
      saved.tenant_id === tenant.id &&
        saved.nombre === row.name &&
        saved.descripcion === row.description &&
        saved.price === price &&
        saved.arte === row.art &&
        saved.activo === row.active,
      'VERIFY'
    )
  }
  const totals = await q.one(
    `SELECT
    (SELECT count(*) FROM public.tenants) = 2 AND
    (SELECT count(*) FROM public.tenantsettings) = 2 AND
    (SELECT count(*) FROM public.usuarios) = $1 AND
    (SELECT count(*) FROM public.productos WHERE tenant_id = $2) = $3 AND
    NOT EXISTS(SELECT 1 FROM public.pedidos) AS ok`,
    [accounts.length + 1, tenant.id, dishes.length]
  )
  check(totals.ok, 'VERIFY')
}

async function main() {
  process.umask(0o077)
  const args = process.argv.slice(2)
  const [file, dir, flag, expected] = args
  const apply = args.length === 4 && flag === '--apply' && /^[0-9a-f]{64}$/.test(expected)
  check((args.length === 2 || apply) && isAbsolute(file) && isAbsolute(dir), 'USAGE')
  check(
    process.platform === 'linux' && process.getuid() !== 0 && process.versions.node.startsWith('24.'),
    'PLATFORM'
  )
  const lite = openStore(file, true)
  let src, digest
  try {
    lite.exec('BEGIN')
    src = extract(lite)
    digest = await fileHash(file)
  } finally {
    lite.close()
  }
  const connect = loadBackend(dir)
  const full = await connect()
  try {
    check(full.mode === 'normal', 'VERSION')
    check(full.currency === src.store.currency, 'CURRENCY')
    const target = await full.tx(async (q) => {
      if (apply) {
        await q.rows("SET LOCAL lock_timeout='5s'")
        await q.rows(`LOCK TABLE public.tenants,public.tenantsettings,public.usuarios,public.productos,
          public.pedidos,public.sesiones IN SHARE ROW EXCLUSIVE MODE`)
      } else {
        await q.rows('SET TRANSACTION READ ONLY')
        check((await q.one('SHOW transaction_read_only')).transaction_read_only === 'on', 'READ_ONLY')
      }
      const identity = await checkTarget(q, src, digest)
      if (apply) {
        check(identity === expected, 'TARGET')
        await transfer(q, src)
      }
      return identity
    })
    console.log(
      'Restaurants 1 · Accounts ' +
        src.accounts.length +
        ' · Dishes ' +
        src.dishes.length +
        ' · Archived orders ' +
        src.historic +
        ' · ' +
        src.store.currency
    )
    if (apply) console.log('Committed. Verify accounts and menu before opening traffic.')
    else console.log('Read-only check passed. Review the counts. Apply only with --apply ' + target)
  } finally {
    await full.close()
  }
}

const reasons = {
  USAGE: 'Use absolute paths to a private backup and the licensed backend. See docs/UPGRADE.md.',
  PLATFORM: 'Use Node 24 on Linux as the non-root owner of both installations.',
  VERSION: 'Require a pristine licensed FoodRush 1.0.0 installation in normal mode with no examples.',
  CURRENCY: 'Currency differs. Set up a fresh destination with the same currency.',
  OPEN: 'Finish or cancel open orders and create a new backup.',
  NOT_EMPTY: 'Require a new destination with only its platform owner, no sign-ins and no other data.',
  OVERLAP: 'Choose a different platform owner email during the fresh installation.',
  PATH: 'Use owned absolute directories and a private FOODRUSH_HOME.',
  TARGET: 'The checked snapshot or destination changed. Review the dry run again.',
  LIVE_SESSIONS: 'Use a verified backup created with the backup command.',
  READ_ONLY: 'Unable to confirm a read-only transaction.',
  ACCOUNT: 'Check account compatibility.',
  VERIFY: 'Verification failed. Inspect the destination before trying again.',
}
main().catch((error) => {
  const reason =
    error instanceof Problem && Object.hasOwn(reasons, error.message) && reasons[error.message]
  console.error(
    reason ||
      'Import stopped. Verify the backup, destination, permissions and transaction outcome before retrying.'
  )
  process.exitCode = 1
})
