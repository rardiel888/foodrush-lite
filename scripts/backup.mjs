import { copyStore } from '../server/store.mjs'
process.umask(0o077)
const args = process.argv.slice(2)
const restore = args[0] === '--restore'
if (restore) args.shift()
try {
  if (args.length !== 1) throw new Error('USAGE')
  await copyStore(args[0], restore)
  console.log(restore ? 'Restored / Copia recuperada.' : 'Verified backup / Copia verificada.')
} catch {
  console.error(
    'Stopped. Use an absolute path in a private folder (0700) and a new destination. Check the source and permissions.'
  )
  console.error(
    'Proceso detenido. Usa una ruta absoluta, una carpeta privada (0700) y un destino nuevo. Revisa el origen y los permisos.'
  )
  process.exitCode = 1
}
