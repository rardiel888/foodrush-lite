<script setup>
import { onMounted, ref } from 'vue'
import { t, explain, outside } from './i18n'
import {
  app,
  money,
  update,
  lines,
  count,
  subtotal,
  total,
  checkout,
  reconcile,
  loadMenu,
} from './client'
import Dialog from './Dialog.vue'
import Icon from './Icon.vue'
const address = ref('')
const error = ref('')

async function checkOrder() {
  error.value = ''
  try {
    await reconcile()
  } catch (e) {
    error.value = e.message
  }
}
onMounted(() => {
  if (app.pending) void checkOrder()
})
async function submit() {
  if (!app.user) {
    app.modal = 'checkoutLogin'
    return
  }
  error.value = ''
  if (!address.value.trim()) {
    error.value = 'INVALID'
    return
  }
  try {
    await checkout(address.value)
  } catch (e) {
    error.value = e.message
    if (e.message === 'REUSED') await checkOrder()
  }
}
async function reload() {
  try {
    await loadMenu()
    error.value = ''
  } catch (e) {
    error.value = e.message
  }
}
</script>
<template>
  <Dialog :title="t('Your bag', 'Tu bolsa')" :busy="app.sending" @close="app.modal = ''">
    <div v-if="app.pending && !app.sending" class="stack caution" role="status">
      <p>
        {{
          app.checked
            ? t(
                'No order found yet. Retry with this same reference or check again.',
                'El pedido aún no aparece. Reintenta con la misma referencia o vuelve a comprobarlo.'
              )
            : t(
                'We need to check your last order before you try again.',
                'Comprobemos el último pedido antes de volver a intentarlo.'
              )
        }}
      </p>
      <button class="outline" type="button" @click="checkOrder">
        {{ t('Check order', 'Comprobar pedido') }}
      </button>
    </div>
    <p v-if="app.changed" class="caution" role="alert">{{ explain('OFFER') }}</p>
    <div v-if="!count" class="empty">
      <Icon name="bag" :size="42" />
      <h3>{{ t('Your bag is empty', 'Tu bolsa está vacía') }}</h3>
      <button class="primary" @click="app.modal = ''">{{ t('See menu', 'Ver menú') }}</button>
    </div>
    <form
      v-else
      method="post"
      action="/api/orders"
      class="stack"
      aria-labelledby="modal-title"
      @submit.prevent="submit"
    >
      <div v-for="line in lines" :key="line.id" class="bag-line">
        <div>
          <strong>{{ line.name }}</strong>
          <div class="muted">{{ money(line.price) }} × {{ line.quantity }}</div>
        </div>
        <div class="stepper">
          <button
            class="square"
            type="button"
            :disabled="app.sending"
            :aria-label="t('Remove one ', 'Quitar uno de ') + line.name"
            @click="update(line, -1)"
          >
            <Icon name="minus" />
          </button>
          <strong>{{ line.quantity }}</strong>
          <button
            class="square"
            type="button"
            :disabled="app.sending"
            :aria-label="t('Add one ', 'Añadir uno de ') + line.name"
            @click="update(line, 1)"
          >
            <Icon name="plus" />
          </button>
        </div>
      </div>
      <div class="summary">
        <div class="row">
          <span>Subtotal</span><span>{{ money(subtotal) }}</span>
        </div>
        <div class="row">
          <span>{{ t('Delivery fee', 'Envío') }}</span
          ><span>{{ money(app.store.fee) }}</span>
        </div>
        <div class="row">
          <strong>Total · {{ app.store.currency }}</strong
          ><strong>{{ money(total) }}</strong>
        </div>
      </div>
      <label v-if="app.user"
        >{{ t('Delivery address', 'Dirección de entrega') }}
        <textarea
          name="address"
          required
          v-model="address"
          autocomplete="street-address"
          rows="2"
          maxlength="255"
          :disabled="app.sending"
        ></textarea>
      </label>
      <p class="hint">{{ outside() }}</p>
      <p v-if="error && !(app.changed && error === 'OFFER')" class="alert" role="alert">
        {{ explain(error) }}
      </p>
      <button v-if="error === 'NETWORK' && !app.pending" type="button" class="outline" @click="reload">
        {{ t('Refresh prices', 'Actualizar precios') }}
      </button>
      <button
        type="submit"
        class="primary"
        :disabled="app.sending || Boolean(app.pending && !app.checked)"
      >
        {{
          app.sending
            ? t('Checking…', 'Comprobando…')
            : !app.user
              ? t('Sign in to order', 'Entra para pedir')
              : app.pending
                ? t('Retry with same reference', 'Reintentar con la misma referencia')
                : app.changed
                  ? t('Confirm updated order', 'Confirmar pedido actualizado')
                  : t('Place order', 'Hacer pedido')
        }}
        <Icon name="arrow" />
      </button>
    </form>
  </Dialog>
</template>
