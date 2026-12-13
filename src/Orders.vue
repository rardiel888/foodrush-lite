<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { app, api, admin, money } from './client'
import { t, explain, label, day, clock, outside } from './i18n'
import Dialog from './Dialog.vue'
import Icon from './Icon.vue'

const stages = ['pending', 'accepted', 'preparing', 'dispatched']
const next = { pending: 'accepted', accepted: 'preparing', preparing: 'dispatched' }
const action = (state) =>
  ({
    pending: t('Accept order', 'Aceptar pedido'),
    accepted: t('Start preparing', 'Empezar a preparar'),
    preparing: t('Mark dispatched', 'Marcar despachado'),
  })[state]
const filter = ref(app.archive || app.latest?.closed ? 'closed' : 'open')
const page = ref(1)
const moved = ref(false)
const rows = ref([])
const more = ref(false)
const busy = ref(false)
const loading = ref(false)
const error = ref('')
const confirming = ref(null)
const refreshed = ref(0)
let serial = 0
let timer

async function fetchOrders(quiet = false) {
  if (quiet && (document.hidden || busy.value || confirming.value || app.modal || loading.value)) return
  const request = ++serial
  loading.value = true
  try {
    const data = await api(
      'orders?filter=' + filter.value + '&page=' + page.value,
      'GET',
      undefined,
      quiet
    )
    if (request !== serial) return
    if (!data.orders.length && page.value > 1) {
      page.value--
      return fetchOrders()
    }
    if (
      !admin.value &&
      filter.value === 'open' &&
      page.value === 1 &&
      !data.more &&
      rows.value.some((previous) => !data.orders.some((current) => current.id === previous.id))
    ) {
      moved.value = true
      app.latest = null
    }
    rows.value = data.orders
    more.value = data.more
    refreshed.value = Date.now()
    if (!quiet || error.value === 'NETWORK') error.value = ''
  } catch (e) {
    if (serial === request) error.value = e.message
  } finally {
    if (serial === request) loading.value = false
  }
}
function tab(which, n = 1) {
  moved.value = false
  filter.value = which
  page.value = n
  app.latest = null
  rows.value = []
  more.value = false
  void fetchOrders()
}
function change(order, state) {
  if (state === 'cancelled' || state === 'dispatched') {
    confirming.value = { order, state }
  } else void save(order, state)
}
async function save(order, state) {
  if (busy.value) return
  busy.value = true
  serial++
  loading.value = false
  let fault = ''
  try {
    await api('orders/' + order.id, 'PATCH', { expected: order.state, state })
    if (app.latest?.id === order.id) app.latest = null
    app.notice = '#' + order.id + ' · ' + label(state)
  } catch (e) {
    fault = e.message
  } finally {
    confirming.value = null
    await fetchOrders()
    busy.value = false
    if (fault) error.value = fault
  }
}
const resume = () => {
  if (!document.hidden) void fetchOrders(true)
}
onMounted(() => {
  void fetchOrders()
  if (!app.archive) {
    timer = setInterval(() => fetchOrders(true), 12000)
    document.addEventListener('visibilitychange', resume)
  }
})
onUnmounted(() => {
  clearInterval(timer)
  document.removeEventListener('visibilitychange', resume)
  serial++
})
</script>
<template>
  <section aria-labelledby="orders-title">
    <div class="row page-heading">
      <div>
        <p class="eyebrow">{{ app.store.name }}</p>
        <h1 id="orders-title">{{ admin ? t('Kitchen', 'Cocina') : t('My orders', 'Mis pedidos') }}</h1>
      </div>
      <div class="cluster">
        <span v-if="refreshed" class="hint"
          >{{ t('Updated', 'Actualizado') }} {{ clock(refreshed) }}</span
        >
        <button class="outline" :disabled="busy || loading" @click="fetchOrders()">
          <Icon name="refresh" :size="18" /> {{ t('Refresh', 'Actualizar') }}
        </button>
      </div>
    </div>
    <div v-if="app.latest" class="success row" role="status">
      <strong
        >{{
          app.latest.recovered
            ? t('Order found', 'Encontramos tu pedido')
            : t('Order received', 'Pedido recibido')
        }}
        #{{ app.latest.id }}</strong
      >
      <button class="square plain" :aria-label="t('Dismiss', 'Cerrar aviso')" @click="app.latest = null">
        <Icon name="close" />
      </button>
    </div>
    <div v-if="moved" class="success row" role="status">
      <span>{{ t('An order moved to your history.', 'Uno de tus pedidos pasó al historial.') }}</span>
      <button class="plain link" @click="tab('closed')">
        {{ t('View closed orders', 'Ver pedidos cerrados') }}
      </button>
    </div>
    <div class="tabs">
      <button v-if="!app.archive" :aria-pressed="filter === 'open'" @click="tab('open')">
        {{ t('In progress', 'En curso') }}
      </button>
      <button :aria-pressed="filter === 'closed'" @click="tab('closed')">
        {{ t('History', 'Historial') }}
      </button>
      <button v-if="app.archive" :aria-pressed="filter === 'open'" @click="tab('open')">
        {{ t('Open at backup', 'Abiertos al guardar') }}
      </button>
    </div>
    <p v-if="error" class="alert" role="alert">{{ explain(error) }}</p>
    <div v-if="!rows.length && !error" class="empty">
      <Icon name="ticket" :size="40" />
      <h3>
        {{
          loading
            ? t('Loading…', 'Cargando…')
            : filter === 'open'
              ? t('No orders in progress', 'Sin pedidos en curso')
              : t('No closed orders yet', 'Aún no hay pedidos cerrados')
        }}
      </h3>
      <a v-if="!admin && !app.archive" href="#menu" class="primary">{{ t('See menu', 'Ver menú') }}</a>
      <p v-else-if="!app.archive" class="muted">
        {{
          t('New tickets appear here automatically.', 'Los pedidos nuevos aparecen aquí automáticamente.')
        }}
      </p>
    </div>
    <div v-else class="tickets">
      <article
        class="ticket"
        v-for="order in rows"
        :key="order.id"
        :aria-label="t('Order ', 'Pedido ') + order.id"
      >
        <div class="ticket-head">
          <div class="row">
            <h2>#{{ String(order.id).padStart(3, '0') }}</h2>
            <span class="state" :class="order.state">{{ label(order.state) }}</span>
          </div>
          <p class="hint">{{ day(order.created) }} · {{ clock(order.created) }}</p>
          <div v-if="order.state !== 'cancelled'" class="progress" aria-hidden="true">
            <span
              v-for="(step, n) in stages"
              :key="step"
              :class="{ done: n <= stages.indexOf(order.state) }"
            ></span>
          </div>
        </div>
        <div class="ticket-body">
          <div class="ticket-person">
            <strong v-if="admin">{{ order.customer }}</strong>
            <span v-if="admin" class="hint">{{ order.email }}</span>
            <p><Icon name="pin" :size="17" /> {{ order.address }}</p>
          </div>
          <div class="summary">
            <div class="row line" v-for="(item, i) in order.items" :key="i">
              <span>{{ item.quantity }} × {{ item.name }}</span>
              <span>{{ money(item.quantity * item.price) }}</span>
            </div>
            <div class="row hint">
              <span>{{ t('Delivery fee', 'Envío') }}</span
              ><span>{{ money(order.fee) }}</span>
            </div>
            <div class="row">
              <strong>Total · {{ app.store.currency }}</strong
              ><strong>{{ money(order.total) }}</strong>
            </div>
          </div>
          <details>
            <summary>{{ t('Order timeline', 'Historial del pedido') }}</summary>
            <div class="row hint" v-for="event in order.events" :key="event.state">
              <span>{{ label(event.state) }}</span
              ><span>{{ day(event.changed) }} · {{ clock(event.changed) }}</span>
            </div>
          </details>
          <p v-if="!admin && order.state !== 'cancelled'" class="hint">{{ outside() }}</p>
          <div v-if="next[order.state] && !app.archive" class="ticket-actions">
            <button
              v-if="admin"
              class="primary"
              :disabled="busy"
              @click="change(order, next[order.state])"
            >
              {{ action(order.state) }} <Icon name="arrow" :size="18" />
            </button>
            <button
              v-if="admin || order.state === 'pending'"
              class="plain danger"
              :disabled="busy"
              @click="change(order, 'cancelled')"
            >
              {{ t('Cancel order', 'Cancelar pedido') }}
            </button>
          </div>
        </div>
      </article>
    </div>
    <div v-if="more || page > 1" class="pager cluster">
      <button class="outline" :disabled="page === 1" @click="tab(filter, page - 1)">
        {{ t('Previous', 'Anterior') }}
      </button>
      <strong>{{ page }}</strong>
      <button class="outline" :disabled="!more" @click="tab(filter, page + 1)">
        {{ t('Next', 'Siguiente') }}
      </button>
    </div>
    <Dialog
      v-if="confirming"
      :title="
        confirming.state === 'cancelled'
          ? t('Cancel order?', '¿Cancelar pedido?')
          : t('Mark dispatched?', '¿Marcar despachado?')
      "
      :busy="busy"
      @close="confirming = null"
    >
      <div class="stack">
        <strong
          >#{{ confirming.order.id }} · {{ confirming.order.customer }} ·
          {{ money(confirming.order.total) }}</strong
        >
        <p>
          {{
            confirming.state === 'cancelled'
              ? t('This closes the order permanently.', 'Esto cierra definitivamente el pedido.')
              : t(
                  'Only confirm once the food leaves the kitchen. This closes the ticket. Payment and delivery are handled separately.',
                  'Confirma cuando la comida haya salido de la cocina. El pedido se cerrará. El cobro y la entrega se gestionan por separado.'
                )
          }}
        </p>
        <button autofocus class="outline" :disabled="busy" @click="confirming = null">
          {{ t('Go back', 'Volver') }}
        </button>
        <button
          :class="confirming.state === 'cancelled' ? 'destructive' : 'primary'"
          :disabled="busy"
          @click="save(confirming.order, confirming.state)"
        >
          {{
            confirming.state === 'cancelled'
              ? t('Yes, cancel order', 'Sí, cancelar pedido')
              : t('Yes, dispatched', 'Sí, despachado')
          }}
        </button>
      </div>
    </Dialog>
  </section>
</template>
