<script setup lang="ts">
import { ref, watch } from 'vue';
import Modal from './Modal.vue';

/** Asks for a free-text reason (cancel, return, failed delivery). The backend requires >= 3 chars. */
const props = defineProps<{ open: boolean; title: string; confirmLabel: string; busy?: boolean; error?: string; danger?: boolean; presets?: string[] }>();
const emit = defineEmits<{ close: []; confirm: [reason: string] }>();
const reason = ref('');
watch(() => props.open, (o) => { if (o) reason.value = ''; });
</script>

<template>
  <Modal :open="open" :title="title" @close="emit('close')">
    <form class="stack" @submit.prevent="emit('confirm', reason.trim())">
      <div v-if="presets?.length" class="row">
        <button v-for="p in presets" :key="p" type="button" class="btn sm" @click="reason = p">{{ p }}</button>
      </div>
      <label class="field">
        Reason
        <textarea v-model="reason" rows="3" required minlength="3" maxlength="255" />
      </label>
      <div v-if="error" class="error-box" role="alert">{{ error }}</div>
      <div class="row">
        <span class="spacer" />
        <button type="button" class="btn" @click="emit('close')">Back</button>
        <button type="submit" class="btn" :class="danger ? 'danger' : 'primary'" :disabled="busy || reason.trim().length < 3">{{ confirmLabel }}</button>
      </div>
    </form>
  </Modal>
</template>
