<script setup>
import { computed, onMounted, ref } from 'vue'
import { app, api, loadMenu, money } from './client'
import { t, explain, decimal, parsePrice } from './i18n'
import Dialog from './Dialog.vue'
import Icon from './Icon.vue'
import FoodArt from './FoodArt.vue'

const rows = ref([])
const settings = ref(null)
const mode = ref('')
const draft = ref({})
const busy = ref(false)
const error = ref('')
const success = ref('')
const query = ref('')
const results = computed(() =>
  rows.value.filter((d) => d.name.toLowerCase().includes(query.value.toLowerCase().trim()))
)
const illustrations = computed(() => ({
  burger: t('Burger', 'Hamburguesa'),
  pizza: 'Pizza',
  tacos: 'Tacos',
  salad: t('Salad', 'Ensalada'),
  bowl: t('Bowl', 'Bol'),
  fries: t('Fries', 'Papas'),
  cake: t('Cake', 'Pastel'),
  soda: t('Drink', 'Bebida'),
}))

async function refresh() {
  const data = await api('manage')
  rows.value = data.dishes
  settings.value = data.store
  await loadMenu()
}
async function reload() {
  error.value = ''
  try {
    await refresh()
  } catch (e) {
    error.value = e.message
  }
}
onMounted(reload)
function edit(which, value) {
  success.value = ''
  error.value = ''
  draft.value = value
    ? { ...value }
    : { name: '', description: '', price: '', active: true, art: 'burger' }
  if (value) {
    const key = which === 'store' ? 'fee' : 'price'
    draft.value[key] = decimal(value[key])
  }
  mode.value = which
}
function closeEditor() {
  mode.value = ''
  error.value = ''
}

async function save() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { id, currency, ...data } = draft.value
    if (mode.value === 'store') {
      data.fee = parsePrice(data.fee, 0)
      await api('store', 'PUT', data)
    } else {
      data.price = parsePrice(data.price, 1)
      await api(id ? 'dishes/' + id : 'dishes', id ? 'PUT' : 'POST', data)
      query.value = ''
    }
    mode.value = ''
    success.value = t('Saved', 'Guardado') + ' · ' + data.name
    await refresh()
  } catch (e) {
    error.value = e.message
    if (error.value === 'STALE') {
      try {
        await refresh()
      } catch {
        error.value = 'NETWORK'
      }
    }
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section aria-labelledby="manage-title">
    <div class="row page-heading">
      <div>
        <p class="eyebrow">{{ app.store.name }}</p>
        <h1 id="manage-title">{{ t('Manage menu', 'Gestionar menú') }}</h1>
      </div>
      <button class="outline" :disabled="!settings" @click="edit('store', settings)">
        <Icon name="settings" />{{ t('Restaurant settings', 'Configurar restaurante') }}
      </button>
    </div>
    <div v-if="!mode && error" class="alert row" role="alert">
      {{ explain(error) }} <button class="outline" @click="reload">{{ t('Reload', 'Recargar') }}</button>
    </div>
    <p class="success" role="status" v-if="success">{{ success }}</p>
    <div class="row toolbar">
      <search class="finder">
        <Icon name="search" />
        <input
          type="search"
          name="filter"
          :placeholder="t('Find a dish', 'Buscar plato')"
          :aria-label="t('Find a dish', 'Buscar plato')"
          v-model="query"
        />
      </search>
      <button class="primary" :disabled="!settings" @click="edit('dish')">
        <Icon name="plus" />{{ t('New dish', 'Nuevo plato') }}
      </button>
    </div>
    <p v-if="settings && !results.length" class="empty">
      {{
        query
          ? t('No matches', 'Sin coincidencias')
          : t('Add your first dish to open the menu.', 'Crea el primer plato para abrir el menú.')
      }}
    </p>
    <ul class="inventory">
      <li v-for="d in results" :key="d.id">
        <FoodArt :art="d.art" />
        <strong>{{ d.name }}</strong>
        <span>{{ money(d.price) }}</span>
        <span class="state" :class="d.active ? 'dispatched' : 'cancelled'">{{
          d.active ? t('Available', 'Disponible') : t('Paused', 'Pausado')
        }}</span>
        <button class="outline" :aria-label="t('Edit ', 'Editar ') + d.name" @click="edit('dish', d)">
          <Icon name="edit" :size="17" />{{ t('Edit', 'Editar') }}
        </button>
      </li>
    </ul>
    <aside class="upgrade stack">
      <h2>{{ t('Adding restaurants or drivers?', '¿Más restaurantes o repartidores?') }}</h2>
      <p>
        {{
          t(
            'FoodRush on Codester includes courier accounts, assignment, delivery codes, cash records and receipts. Keep your menu and customer logins when you upgrade.',
            'FoodRush en Codester incluye repartidores, asignaciones, códigos de entrega, registro de cobros en efectivo y recibos. Conserva tu menú y las cuentas al migrar.'
          )
        }}
      </p>
      <div class="cluster">
        <a
          class="primary"
          href="https://foodrush-demo.srv1700408.hstgr.cloud/"
          target="_blank"
          rel="noopener noreferrer"
          >{{ t('Try full demo', 'Probar demo completa') }} <Icon name="external" :size="17"
        /></a>
        <a
          href="https://www.codester.com/items/79695/multi-restaurant-food-delivery-nodejs"
          target="_blank"
          rel="noopener noreferrer"
          >{{ t('View on Codester', 'Ver en Codester') }} <Icon name="external" :size="16"
        /></a>
        <a
          href="https://github.com/rardiel888/foodrush-lite/blob/main/docs/UPGRADE.md"
          target="_blank"
          rel="noopener noreferrer"
          >{{ t('Migration guide', 'Guía de migración') }}</a
        >
      </div>
    </aside>

    <Dialog
      v-if="mode"
      :title="
        mode === 'store'
          ? t('Restaurant settings', 'Configurar restaurante')
          : draft.id
            ? t('Edit dish', 'Editar plato')
            : t('New dish', 'Nuevo plato')
      "
      :busy="busy"
      @close="closeEditor"
    >
      <form
        method="post"
        :action="mode === 'store' ? '/api/store' : '/api/dishes'"
        class="stack"
        aria-labelledby="modal-title"
        @submit.prevent="save"
      >
        <label
          >{{ t('Name', 'Nombre') }}
          <input
            name="name"
            autofocus
            v-model="draft.name"
            required
            :maxlength="mode === 'store' ? 70 : 80"
          />
        </label>
        <template v-if="mode === 'store'">
          <label
            >{{ t('Public contact', 'Contacto público') }}
            <input name="contact" maxlength="120" v-model="draft.contact" />
          </label>
          <label
            >{{ t('Delivery fee', 'Costo de envío') }} · {{ app.store.currency }}
            <input name="fee" inputmode="decimal" required v-model="draft.fee" />
          </label>
          <label
            >{{ t('Accent color', 'Color de acento') }}
            <input name="color" type="color" v-model="draft.color" />
          </label>
        </template>
        <template v-else>
          <label
            >{{ t('Description', 'Descripción') }}
            <textarea name="description" rows="2" maxlength="180" v-model="draft.description"></textarea>
          </label>
          <label
            >{{ t('Price', 'Precio') }} · {{ app.store.currency }}
            <input name="price" inputmode="decimal" required v-model="draft.price" />
          </label>
          <div class="row artwork">
            <label
              >{{ t('Illustration', 'Ilustración') }}
              <select name="art" v-model="draft.art">
                <option v-for="(label, k) in illustrations" :value="k" :key="k">{{ label }}</option>
              </select>
            </label>
            <FoodArt :art="draft.art" />
          </div>
          <label class="checkbox">
            <input type="checkbox" name="active" v-model="draft.active" />
            {{ t('Available on the menu', 'Disponible en el menú') }}
          </label>
        </template>
        <p role="alert" v-if="error" class="alert">{{ explain(error) }}</p>
        <button type="submit" class="primary" :disabled="busy">
          {{ t('Save changes', 'Guardar cambios') }} <Icon name="check" />
        </button>
      </form>
    </Dialog>
  </section>
</template>
