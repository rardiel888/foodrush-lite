<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { t } from './i18n'
import Icon from './Icon.vue'

defineProps({ title: String, busy: Boolean })
const emit = defineEmits(['close'])
const dialog = ref(null)
onMounted(() => dialog.value.showModal())
onBeforeUnmount(() => dialog.value.close())
</script>
<template>
  <dialog
    ref="dialog"
    aria-labelledby="modal-title"
    @cancel="busy ? $event.preventDefault() : emit('close')"
  >
    <div class="row modal-head">
      <h2 id="modal-title">{{ title }}</h2>
      <button
        type="button"
        class="square plain"
        :disabled="busy"
        :aria-label="t('Close', 'Cerrar')"
        @click="emit('close')"
      >
        <Icon name="close" />
      </button>
    </div>
    <slot />
  </dialog>
</template>
