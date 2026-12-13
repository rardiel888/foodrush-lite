<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watchEffect } from 'vue'
import { t, language, explain } from './i18n'
import {
  app,
  admin,
  api,
  setSession,
  loadMenu,
  sessionNumber,
  count,
  money,
  total,
  go,
  refreshSession,
} from './client'
import Menu from './Menu.vue'
import Auth from './Auth.vue'
import Cart from './Cart.vue'
import Orders from './Orders.vue'
import Manage from './Manage.vue'
import Dialog from './Dialog.vue'
import Icon from './Icon.vue'

const starting = ref(false)
const logoutBusy = ref(false)
const main = ref(null)
const pages = computed(() => {
  const links = [{ key: 'menu', icon: 'menu', title: t('Menu', 'Menú') }]
  if (app.user)
    links.push({
      key: 'orders',
      icon: 'ticket',
      title: admin.value ? t('Kitchen', 'Cocina') : t('My orders', 'Mis pedidos'),
    })
  if (admin.value && !app.archive)
    links.push({ key: 'manage', icon: 'settings', title: t('Manage', 'Gestionar') })
  return links
})

watchEffect(() => {
  const title = pages.value.find((p) => p.key === app.page)?.title
  document.title =
    (title ? title + ' · ' : '') + (app.store?.name ? app.store.name + ' · ' : '') + 'FoodRush Lite'
})
async function navigate(focus = true) {
  if (app.sending) return
  const key = location.hash.slice(1)
  const target = pages.value.some((p) => p.key === key)
    ? key
    : admin.value || (app.user && app.archive)
      ? 'orders'
      : 'menu'
  app.modal = ''
  app.page = target
  if (key !== target) history.replaceState(null, '', '#' + target)
  if (target !== 'orders') app.latest = null
  if (focus) {
    await nextTick()
    main.value?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    if (target === 'menu') {
      try {
        await loadMenu()
      } catch (e) {
        app.error = e.message
      }
    }
  }
}
async function start() {
  starting.value = true
  app.error = ''
  try {
    setSession(await api('session'))
    await loadMenu()
    await navigate(false)
    app.ready = true
    if (app.pending) app.modal = 'bag'
  } catch (e) {
    app.error = e.message
  } finally {
    starting.value = false
  }
}
async function logout() {
  logoutBusy.value = true
  try {
    const result = await api('logout', 'POST', {})
    setSession(result)
    go('menu')
    app.error = ''
    await loadMenu()
  } catch (e) {
    app.modal = ''
    app.error = e.message
  } finally {
    logoutBusy.value = false
  }
}
const hashChange = () => navigate()
const refocus = () => {
  if (!document.hidden && app.ready) void refreshSession()
}
onMounted(() => {
  void start()
  window.addEventListener('hashchange', hashChange)
  document.addEventListener('visibilitychange', refocus)
  window.addEventListener('pageshow', refocus)
  window.addEventListener('focus', refocus)
})
onUnmounted(() => {
  window.removeEventListener('hashchange', hashChange)
  document.removeEventListener('visibilitychange', refocus)
  window.removeEventListener('pageshow', refocus)
  window.removeEventListener('focus', refocus)
})
</script>
<template>
  <a class="skip" href="#content" @click.prevent="main.focus()">{{
    t('Skip to content', 'Saltar al contenido')
  }}</a>
  <header>
    <div class="wrap mast">
      <a href="#menu" class="brand" aria-label="FoodRush Lite">
        <img src="/mark.svg" alt="" width="40" height="40" /><span>FoodRush</span><small>Lite</small>
      </a>
      <nav v-if="app.user" :aria-label="t('Main', 'Principal')">
        <a
          v-for="page in pages"
          :key="page.key"
          :href="'#' + page.key"
          :aria-current="app.page === page.key ? 'page' : undefined"
        >
          <Icon :name="page.icon" :size="19" />{{ page.title }}
        </a>
      </nav>
      <div class="actions">
        <button
          class="plain language"
          :aria-label="t('Cambiar a español', 'Switch to English')"
          @click="language = t('es', 'en')"
        >
          <Icon name="globe" :size="18" />{{ t('ES', 'EN') }}
        </button>
        <button
          v-if="app.ready"
          class="plain account"
          :aria-label="app.user ? t('Account', 'Cuenta') : t('Sign in', 'Entrar')"
          @click="app.modal = app.user ? 'account' : 'login'"
        >
          <Icon name="user" /><span>{{ app.user ? app.user.name : t('Sign in', 'Entrar') }}</span>
        </button>
        <button
          v-if="app.ready && !admin && !app.archive"
          class="bag"
          :aria-label="t('Your bag', 'Tu bolsa') + ' · ' + count"
          @click="app.modal = 'bag'"
        >
          <Icon name="bag" /><span>{{ t('Bag', 'Bolsa') }}</span
          ><strong>{{ count }}</strong>
        </button>
      </div>
    </div>
  </header>
  <main
    id="content"
    ref="main"
    tabindex="-1"
    class="wrap"
    :class="{ 'has-bag': count && app.page === 'menu' }"
  >
    <p role="status" class="sr">{{ app.notice }}</p>
    <div v-if="app.error" role="alert" class="alert row">
      <span>{{ explain(app.error) }}</span>
      <button v-if="!app.ready" class="outline" @click="start">{{ t('Retry', 'Reintentar') }}</button>
      <button
        v-else
        class="square plain"
        :aria-label="t('Dismiss', 'Cerrar aviso')"
        @click="app.error = ''"
      >
        <Icon name="close" />
      </button>
    </div>
    <p v-if="starting" class="empty">{{ t('Opening restaurant…', 'Abriendo restaurante…') }}</p>
    <template v-else-if="app.ready">
      <p v-if="app.archive" class="caution">
        {{ t('Order archive · Read only', 'Archivo de pedidos · Solo lectura') }}
      </p>
      <div class="caution row" v-if="app.pending && !app.sending && !app.modal">
        {{ t('One order still needs checking.', 'Hay un pedido por comprobar.') }}
        <button class="outline" @click="app.modal = 'bag'">
          {{ t('Check order', 'Comprobar pedido') }}
        </button>
      </div>
      <Orders v-if="app.page === 'orders' && app.user" :key="sessionNumber" />
      <Manage v-else-if="app.page === 'manage' && admin && !app.archive" :key="sessionNumber" />
      <Menu v-else />
      <button
        v-if="count && app.page === 'menu' && !admin && !app.archive"
        class="bag-shortcut"
        @click="app.modal = 'bag'"
      >
        <Icon name="bag" /><span>{{ t('View bag', 'Ver bolsa') }} ({{ count }})</span
        ><strong>{{ money(total) }}</strong>
      </button>
    </template>
  </main>
  <footer class="wrap">
    <span>FoodRush Lite</span>
    <a href="https://github.com/rardiel888/foodrush-lite" target="_blank" rel="noopener noreferrer">{{
      t('Source code', 'Código fuente')
    }}</a>
    <a href="/notices.txt" target="_blank" rel="noopener noreferrer">{{ t('Licenses', 'Licencias') }}</a>
  </footer>
  <Auth v-if="app.modal === 'login' || app.modal === 'checkoutLogin'" />
  <Cart v-else-if="app.modal === 'bag' && !admin && !app.archive" />
  <Dialog
    v-else-if="app.modal === 'account' && app.user"
    :title="t('Account', 'Cuenta')"
    :busy="logoutBusy"
    @close="app.modal = ''"
  >
    <div class="stack">
      <p>
        <strong>{{ app.user.name }}</strong
        ><br /><span>{{ app.user.email }}</span>
      </p>
      <button class="outline" :disabled="logoutBusy" @click="logout">
        <Icon name="logout" />{{ t('Sign out', 'Salir') }}
      </button>
    </div>
  </Dialog>
</template>
