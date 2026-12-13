import { accessSync } from 'node:fs'
import { application } from './http.mjs'
import { openStore } from './store.mjs'

process.umask(0o077)
const args = process.argv.slice(2)
const archive = args[0] === '--archive'
const port = Number(process.env.PORT || (archive ? 3031 : 3030))
const origin = process.env.PUBLIC_ORIGIN || ''
try {
  accessSync(new URL('../dist/index.html', import.meta.url))
  if (
    (archive ? args.length !== 2 : args.length) ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error('ARGS')
  }
  const db = openStore(archive ? args[1] : undefined, archive)
  const app = application(db, { origin, archive })
  const server = app.listen(port, '127.0.0.1', () => {
    console.log(
      'FoodRush Lite' + (archive ? ' · Read-only archive' : ''),
      origin || 'http://127.0.0.1:' + port
    )
  })
  server.requestTimeout = 15000
  server.headersTimeout = 10000
  server.once('error', () => {
    console.error('Cannot listen on this port / Puerto no disponible.')
    db.close()
    process.exitCode = 1
  })
  const close = () => server.close(() => db.close())
  process.once('SIGINT', close)
  process.once('SIGTERM', close)
} catch {
  console.error(
    'Cannot start. Check pnpm run build, setup, private directory permissions and server settings.'
  )
  console.error(
    'No se pudo iniciar. Revisa compilación, instalación, permisos de la carpeta privada y configuración.'
  )
  process.exitCode = 1
}
