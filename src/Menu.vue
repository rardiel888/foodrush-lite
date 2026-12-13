<script setup>
import { computed, ref } from 'vue'
import { t } from './i18n'
import { app, admin, money, update } from './client'
import FoodArt from './FoodArt.vue'
import Icon from './Icon.vue'

const query = ref('')
const sort = ref('menu')
const simplify = (value) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const results = computed(() => {
  const q = simplify(query.value.trim())
  const rows = app.dishes.filter((d) => simplify(d.name + ' ' + d.description).includes(q))
  if (sort.value === 'low') rows.sort((a, b) => a.price - b.price)
  if (sort.value === 'high') rows.sort((a, b) => b.price - a.price)
  return rows
})
const featured = computed(() => {
  const art = [...new Set(app.dishes.map((d) => d.art))]
  return [
    art[0],
    art.find((a) => a !== art[0] && a === 'fries') || art[1],
    art.find((a) => a !== art[0] && a === 'soda') || art[2],
  ]
})
</script>
<template>
  <section class="cover" :style="{ '--accent': app.store.color }" aria-labelledby="restaurant">
    <div>
      <p class="eyebrow">
        <span class="stripe" aria-hidden="true"></span>{{ t('Order direct', 'Pide directo') }}
      </p>
      <h1 id="restaurant">{{ app.store.name }}</h1>
      <div class="cover-notes">
        <span
          ><Icon name="bag" :size="18" />
          {{
            app.store.fee
              ? t('Delivery fee', 'Costo de envío') + ' · ' + money(app.store.fee)
              : t('No delivery fee', 'Envío sin costo')
          }}</span
        >
        <span>{{ app.store.currency }}</span>
        <span v-if="app.store.contact">{{ app.store.contact }}</span>
      </div>
    </div>
    <div v-if="featured[0]" class="feature-art" aria-hidden="true">
      <FoodArt v-if="featured[1]" :art="featured[1]" class="side-left" hero />
      <FoodArt v-if="featured[2]" :art="featured[2]" class="side-right" hero />
      <FoodArt :art="featured[0]" class="main-plate" hero />
      <svg viewBox="0 0 430 210" fill="none" class="spark">
        <path
          d="M17 73l-9-4m15-4-6-12m16 11 2-9m289 132 12 7m-7-16 17 1M105 31l5 6m-8 0 11-7M390 104h12m-6-6v12"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
        />
      </svg>
    </div>
  </section>
  <section aria-labelledby="menu-heading">
    <div class="menu-tools">
      <h2 id="menu-heading">{{ t('Menu', 'Menú') }}</h2>
      <search class="finder">
        <Icon name="search" />
        <input
          name="search"
          type="search"
          :placeholder="t('Search dishes', 'Buscar platos')"
          :aria-label="t('Search dishes', 'Buscar platos')"
          v-model="query"
        />
      </search>
      <label class="sort">
        <span class="sr">{{ t('Sort by', 'Ordenar por') }}</span
        ><Icon name="sort" />
        <select name="sort" v-model="sort">
          <option value="menu">{{ t('Menu order', 'Orden del menú') }}</option>
          <option value="low">{{ t('Lowest price', 'Menor precio') }}</option>
          <option value="high">{{ t('Highest price', 'Mayor precio') }}</option>
        </select>
      </label>
    </div>
    <p class="sr" role="status">{{ t('Dishes found', 'Platos encontrados') }} {{ results.length }}</p>
    <div v-if="!results.length" class="empty">
      <h3>
        {{
          query
            ? t('No matches', 'Sin coincidencias')
            : t('No dishes available yet', 'Aún no hay platos disponibles')
        }}
      </h3>
      <button v-if="query" class="outline" @click="query = ''">
        {{ t('Clear search', 'Borrar búsqueda') }}
      </button>
      <a v-else-if="admin && !app.archive" class="primary" href="#manage">{{
        t('Edit menu', 'Editar menú')
      }}</a>
    </div>
    <div v-else class="cards">
      <article v-for="d in results" :key="d.id" class="dish">
        <FoodArt :art="d.art" />
        <div class="dish-body">
          <h3>{{ d.name }}</h3>
          <p v-if="d.description" class="muted">{{ d.description }}</p>
          <div class="row buy">
            <strong class="price">{{ money(d.price) }}</strong>
            <template v-if="!admin && !app.archive">
              <div v-if="app.basket[d.id]" class="stepper">
                <button
                  class="square"
                  :aria-label="t('Remove one ', 'Quitar uno de ') + d.name"
                  @click="update(d, -1)"
                >
                  <Icon name="minus" />
                </button>
                <strong>{{ app.basket[d.id] }}</strong>
                <button
                  class="square"
                  :aria-label="t('Add one ', 'Añadir uno de ') + d.name"
                  @click="update(d, 1)"
                >
                  <Icon name="plus" />
                </button>
              </div>
              <button
                v-else
                class="square primary"
                :aria-label="t('Add ', 'Añadir ') + d.name"
                @click="update(d, 1)"
              >
                <Icon name="plus" :size="24" />
              </button>
            </template>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>
