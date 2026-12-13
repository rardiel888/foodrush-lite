<script setup>
import { ref } from 'vue'
import Dialog from './Dialog.vue'
import Icon from './Icon.vue'
import { t, explain } from './i18n'
import { admin, api, app, go, setSession, loadMenu } from './client'

const register = ref(false)
const email = ref('')
const password = ref('')
const name = ref('')
const busy = ref(false)
const error = ref('')
function switchForm() {
  register.value = !register.value
  error.value = ''
  password.value = ''
}

async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  const fromCart = app.modal === 'checkoutLogin'
  const data = { email: email.value, password: password.value }
  if (register.value) data.name = name.value
  try {
    const result = await api(register.value ? 'register' : 'login', 'POST', data)
    password.value = ''
    setSession(result)
    app.error = ''
    app.modal = ''
    if (admin.value || app.archive) go('orders')
    else if (fromCart || app.pending) app.modal = 'bag'
    try {
      await loadMenu()
    } catch (e) {
      app.error = e.message
    }
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <Dialog
    :title="register ? t('Create account', 'Crear cuenta') : t('Sign in', 'Entrar')"
    :busy="busy"
    @close="app.modal = app.modal === 'checkoutLogin' ? 'bag' : ''"
  >
    <p v-if="register" class="muted">
      {{
        t(
          'Create a customer account to order and check your tickets.',
          'Crea una cuenta de cliente para pedir y consultar tus pedidos.'
        )
      }}
    </p>
    <p v-else-if="app.archive" class="muted">
      {{ t('Read-only order archive.', 'Archivo de pedidos de solo lectura.') }}
    </p>
    <form
      class="stack"
      method="post"
      :action="register ? '/api/register' : '/api/login'"
      aria-labelledby="modal-title"
      @submit.prevent="submit"
    >
      <label v-if="register"
        >{{ t('Name', 'Nombre') }}
        <input name="name" autocomplete="name" v-model="name" required maxlength="70" />
      </label>
      <label
        >{{ t('Email', 'Correo') }}
        <input
          autofocus
          name="email"
          type="email"
          autocomplete="username"
          autocapitalize="none"
          v-model="email"
          required
          maxlength="254"
        />
      </label>
      <label
        >{{ t('Password', 'Contraseña') }}
        <input
          name="password"
          type="password"
          :autocomplete="register ? 'new-password' : 'current-password'"
          v-model="password"
          :aria-describedby="register ? 'password-help' : undefined"
          required
        />
        <span v-if="register" id="password-help" class="hint">{{
          t('At least 12 characters, up to 72 bytes.', 'Al menos 12 caracteres y hasta 72 bytes.')
        }}</span>
      </label>
      <p v-if="error" role="alert" class="alert">{{ explain(error) }}</p>
      <button type="submit" class="primary" :disabled="busy">
        {{ register ? t('Create account', 'Crear cuenta') : t('Sign in', 'Entrar') }}
        <Icon name="arrow" />
      </button>
      <button v-if="!app.archive" type="button" :disabled="busy" class="plain link" @click="switchForm">
        {{
          register
            ? t('Already registered? Sign in', '¿Ya tienes cuenta? Entra')
            : t('New customer? Create account', '¿Primera vez? Crea una cuenta')
        }}
      </button>
    </form>
  </Dialog>
</template>
