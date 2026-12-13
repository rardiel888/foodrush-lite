import { ref, watchEffect } from 'vue'

function initialLanguage() {
  try {
    const saved = localStorage.getItem('foodrush.language')
    if (['en', 'es'].includes(saved)) return saved
  } catch {
    /* Language is optional. */
  }
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'
}
export const language = ref(initialLanguage())
export const t = (en, es) => (language.value === 'es' ? es : en)
export const locale = () => t('en-US', 'es-DO')
watchEffect(() => {
  document.documentElement.lang = language.value
  try {
    localStorage.setItem('foodrush.language', language.value)
  } catch {
    /* Use this tab only. */
  }
})

export function price(amount, currency) {
  return new Intl.NumberFormat(locale(), {
    style: 'currency',
    currency,
    currencyDisplay: currency === 'DOP' ? 'code' : 'narrowSymbol',
  }).format(amount / 100)
}
export function decimal(cents) {
  return Math.floor(cents / 100) + '.' + String(cents % 100).padStart(2, '0')
}
export function parsePrice(value, min) {
  const parts = /^(\d{1,10})(?:[.,](\d{1,2}))?$/.exec(value.trim())
  if (!parts) throw new Error('AMOUNT')
  const cents = Number(parts[1]) * 100 + Number((parts[2] || '').padEnd(2, '0'))
  if (cents < min || cents > 999999999999) throw new Error('AMOUNT')
  return cents
}

const messages = {
  LOGIN: ['Sign in again to continue.', 'Vuelve a entrar para continuar.'],
  SESSION_CHANGED: [
    'The account changed in another tab. Check who is signed in.',
    'La cuenta cambió en otra pestaña. Comprueba quién está conectado.',
  ],
  EMAIL: ['Enter a valid email address.', 'Escribe un correo válido.'],
  PASSWORD: [
    'Use at least 12 characters and at most 72 bytes.',
    'Usa al menos 12 caracteres y un máximo de 72 bytes.',
  ],
  CREDENTIALS: ['Check your email and password.', 'Revisa tu correo y contraseña.'],
  UNAVAILABLE: [
    'This email is in use. Sign in or try a different one.',
    'Este correo ya está en uso. Entra o elige otro.',
  ],
  INVALID: ['Check the fields and try again.', 'Revisa los campos y vuelve a intentarlo.'],
  OFFER: [
    'The menu changed. Check quantities and the new total before confirming.',
    'El menú cambió. Revisa las cantidades y el nuevo total antes de confirmar.',
  ],
  REUSED: [
    'An earlier order used this reference. Check your orders before ordering again.',
    'Hay un pedido anterior con esta referencia. Revisa tus pedidos antes de volver a pedir.',
  ],
  STALE: [
    'Someone updated this. Reopen it to see the latest version.',
    'Ya se actualizó. Vuelve a abrirlo para ver los cambios.',
  ],
  CLOSED: ['This ticket is already closed.', 'Este pedido ya se cerró.'],
  RATE: ['Please wait a minute before trying again.', 'Espera un minuto antes de volver a intentarlo.'],
  AMOUNT: [
    'Use a valid amount with up to two decimal places. Dishes must cost at least 0.01.',
    'Usa un importe válido con hasta dos decimales. El mínimo por plato es 0.01.',
  ],
  FORBIDDEN: [
    'This action is unavailable for this account.',
    'Esta acción no está disponible para esta cuenta.',
  ],
  ARCHIVE: ['This archive is read-only.', 'El archivo es de solo lectura.'],
  STORAGE: [
    'Enable storage in this tab so we can verify your order after a lost connection.',
    'Activa el almacenamiento en esta pestaña para verificar tu pedido si pierdes la conexión.',
  ],
  LIMIT: [
    'One order can contain up to 50 different dishes, with up to 100 units each.',
    'Un pedido admite hasta 50 platos distintos y 100 unidades de cada uno.',
  ],
  TOO_LARGE: [
    'The order is too large. Reduce the quantity.',
    'El total es demasiado alto. Reduce la cantidad.',
  ],
  NETWORK: [
    'Could not connect. Check your connection and try again.',
    'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.',
  ],
}
export function explain(code) {
  return t(...(messages[code] || messages.NETWORK))
}
const states = {
  pending: ['Pending', 'Pendiente'],
  accepted: ['Accepted', 'Aceptado'],
  preparing: ['Preparing', 'En preparación'],
  dispatched: ['Dispatched', 'Despachado'],
  cancelled: ['Cancelled', 'Cancelado'],
}
export const label = (state) => t(...states[state])
export const clock = (time) =>
  new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' }).format(time)
export const day = (time) =>
  new Intl.DateTimeFormat(locale(), { month: 'short', day: 'numeric', year: 'numeric' }).format(time)
export const outside = () =>
  t(
    'Delivery and payment are arranged directly with the restaurant.',
    'El restaurante coordina directamente la entrega y el cobro.'
  )
