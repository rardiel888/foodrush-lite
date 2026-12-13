import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { existsSync } from 'node:fs'
import { filePath, initialize } from '../server/store.mjs'
import { check } from '../server/validation.mjs'

process.umask(0o077)
async function prompt() {
  check(process.stdin.isTTY && process.stdout.isTTY, 'TERMINAL')
  let muted = false
  const output = new Writable({
    write(chunk, _, done) {
      if (!muted) process.stdout.write(chunk)
      done()
    },
  })
  const rl = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 })
  rl.on('SIGINT', () => {
    rl.close()
    process.exitCode = 1
  })
  async function secret(label) {
    process.stdout.write(label)
    muted = true
    try {
      return await rl.question('')
    } finally {
      muted = false
      process.stdout.write('\n')
    }
  }
  try {
    console.log('FoodRush Lite · Restaurant setup / Configurar restaurante')
    const store = await rl.question('Restaurant / Restaurante: ')
    const currency =
      (await rl.question('Currency / Moneda [USD/DOP] (USD): ')).trim().toUpperCase() || 'USD'
    const name = await rl.question('Admin name / Nombre de administrador: ')
    const email = await rl.question('Admin email / Correo: ')
    const password = await secret('Password / Contraseña (12+ characters, max 72 bytes): ')
    check(password === (await secret('Repeat / Repetir: ')), 'MISMATCH')
    return { store, currency, owner: { name, email, password } }
  } finally {
    rl.close()
  }
}

const reasons = {
  MISMATCH: 'Passwords differ / Las contraseñas no coinciden.',
  PASSWORD:
    'Password must be at least 12 characters, at most 72 bytes / Mínimo 12 caracteres y máximo 72 bytes.',
  EMAIL: 'Check email / Revisa el correo.',
  CURRENCY: 'Use USD or DOP / Usa USD o DOP.',
  TERMINAL: 'Use an interactive terminal / Abre una terminal interactiva.',
  EEXIST: 'A store already exists / Ya hay un restaurante en esa carpeta.',
  PRIVATE_PERMISSIONS: 'Use a private directory (0700) / Usa una carpeta privada (0700).',
}
try {
  const args = process.argv.slice(2)
  check(!args.length || (args.length === 1 && args[0] === '--sample'))
  check(!existsSync(filePath(true)), 'EEXIST')
  await initialize({ ...(await prompt()), sample: args.includes('--sample') })
  console.log('Ready / Listo.  pnpm start')
} catch (error) {
  console.error(
    reasons[error.code] ||
      reasons[error.message] ||
      'Check input and private folder / Revisa los datos y la carpeta privada.'
  )
  process.exitCode = 1
}
