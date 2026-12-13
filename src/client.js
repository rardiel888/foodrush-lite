import { computed, reactive, ref } from 'vue'
import { price, t } from './i18n'

export const app = reactive({
  ready: false,
  user: null,
  archive: false,
  error: '',
  page: 'menu',
  modal: '',
  store: null,
  dishes: [],
  basket: {},
  notice: '',
  latest: null,
  changed: false,
  pending: '',
  sending: false,
  checked: false,
})
export const admin = computed(() => app.user?.role === 'admin')
export const money = (cents) => price(cents, app.store.currency)
export const lines = computed(() =>
  app.dishes
    .filter((d) => app.basket[d.id])
    .map((d) => ({
      ...d,
      quantity: app.basket[d.id],
    }))
)
export const count = computed(() => lines.value.reduce((sum, d) => sum + d.quantity, 0))
export const subtotal = computed(() => lines.value.reduce((sum, d) => sum + d.price * d.quantity, 0))
export const total = computed(() => subtotal.value + (count.value ? app.store.fee : 0))
export const sessionNumber = ref(0)
let proof = ''
let checking = false

export function update(dish, step) {
  if (app.sending || app.archive || admin.value) return
  const qty = (app.basket[dish.id] || 0) + step
  if (qty > 100 || (qty === 1 && lines.value.length >= 50)) {
    app.error = 'LIMIT'
    return
  }
  if (qty > 0) app.basket[dish.id] = qty
  else delete app.basket[dish.id]
  app.notice = qty > 0 ? t('In your bag', 'En tu bolsa') + ' · ' + count.value : t('Removed', 'Eliminado')
  app.error = ''
}

export async function api(path, method = 'GET', body, low = false) {
  const epoch = sessionNumber.value
  let response, data
  try {
    response = await fetch('/api/' + path, {
      method,
      credentials: 'same-origin',
      mode: 'same-origin',
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
      priority: low ? 'low' : 'auto',
      headers: { 'X-FoodRush': 'Lite', 'X-Session': proof, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    data = await response.json()
  } catch {
    throw new Error('NETWORK')
  }
  if (epoch !== sessionNumber.value) throw new Error('SESSION_CHANGED')
  if (!response.ok) {
    if (data.error === 'LOGIN' || data.error === 'SESSION_CHANGED') {
      setSession({ user: null, proof: '', archive: app.archive })
      app.error = data.error
      void refreshSession()
    }
    throw new Error(data.error || 'SERVER')
  }
  return data
}

export function go(page) {
  app.page = page
  if (location.hash !== '#' + page) location.hash = page
}

const storageKey = () => 'foodrush.attempt.' + app.user.id
function restoreReference() {
  if (!app.user || admin.value || app.archive) return
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey()) || 'null')
    if (!saved) return
    if (!/^[a-f0-9-]{36}$/.test(saved.id) || !Array.isArray(saved.items)) throw new Error('STORAGE')
    app.pending = saved.id
    app.checked = false
    app.basket = {}
    for (const [id, qty] of saved.items) {
      if (Number.isInteger(id) && Number.isInteger(qty) && qty > 0 && qty <= 100) app.basket[id] = qty
    }
  } catch {
    app.error = 'STORAGE'
  }
}

export function setSession(next) {
  const previous = app.user
  if (proof !== next.proof) {
    sessionNumber.value++
    if (previous || next.user?.role === 'admin') {
      app.basket = {}
      app.latest = null
      app.changed = false
    }
    app.checked = false
    app.pending = ''
    app.modal = ''
    app.notice = ''
  }
  proof = next.proof
  app.archive = next.archive
  app.user = next.user
  if (previous?.id !== next.user?.id) restoreReference()
  if (!next.user && app.page !== 'menu') go('menu')
}

export async function refreshSession() {
  if (checking || app.sending) return
  checking = true
  try {
    const data = await api('session')
    if (data.proof !== proof) {
      setSession(data)
      app.error = 'SESSION_CHANGED'
      go(admin.value ? 'orders' : 'menu')
    }
  } catch (error) {
    if (error.message !== 'SESSION_CHANGED') app.error = error.message
  } finally {
    checking = false
  }
}

let menuRequest = 0
export async function loadMenu() {
  const serial = ++menuRequest
  const data = await api('menu')
  if (serial !== menuRequest) return
  const original = lines.value
  if (original.length && app.store?.fee !== data.store.fee) app.changed = true
  for (const row of original) {
    const next = data.dishes.find((d) => d.id === row.id)
    if (!next || next.price !== row.price || next.name !== row.name) app.changed = true
  }
  for (const key in app.basket) {
    if (!data.dishes.some((d) => d.id === Number(key))) {
      delete app.basket[key]
      app.changed = true
    }
  }
  app.store = data.store
  app.dishes = data.dishes
}

function saveReference() {
  const id = app.pending || crypto.randomUUID()
  const value = JSON.stringify({ id, items: lines.value.map((d) => [d.id, d.quantity]) })
  try {
    sessionStorage.setItem(storageKey(), value)
    if (sessionStorage.getItem(storageKey()) !== value) throw new Error()
  } catch {
    throw new Error('STORAGE')
  }
  app.pending = id
}

function releaseReference() {
  try {
    sessionStorage.removeItem(storageKey())
  } catch {
    app.error = 'STORAGE'
  }
  app.pending = ''
  app.checked = false
}

function confirmed(result, recovered = false) {
  releaseReference()
  app.latest = { id: result.id, recovered, closed: ['dispatched', 'cancelled'].includes(result.state) }
  app.basket = {}
  app.changed = false
  app.modal = ''
  go('orders')
}

export async function reconcile() {
  if (!app.pending || app.sending) return
  app.sending = true
  app.checked = false
  try {
    const result = await api('attempts/' + app.pending)
    confirmed(result, true)
  } catch (error) {
    // A missing reference can still be in flight. Only the original UUID may be retried.
    if (error.message === 'NOT_FOUND') app.checked = true
    else throw error
  } finally {
    app.sending = false
  }
}

export async function checkout(address) {
  if (app.sending || !count.value || (app.pending && !app.checked)) return
  if (total.value > 999999999999) throw new Error('TOO_LARGE')
  const alreadyPending = Boolean(app.pending)
  saveReference()
  app.sending = true
  app.checked = false
  try {
    const result = await api('orders', 'POST', {
      address,
      attempt: app.pending,
      currency: app.store.currency,
      fee: app.store.fee,
      total: total.value,
      items: lines.value.map(({ id, name, quantity, price }) => ({ id, name, quantity, price })),
    })
    confirmed(result, result.replay)
  } catch (error) {
    if (!alreadyPending && ['INVALID', 'OFFER', 'RATE'].includes(error.message)) releaseReference()
    if (error.message === 'OFFER') {
      app.changed = true
      await loadMenu()
    }
    throw error
  } finally {
    app.sending = false
  }
}
