<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';

const props = defineProps<{ open: boolean; title: string; width?: string }>();
const emit = defineEmits<{ close: [] }>();
const dialog = ref<HTMLDialogElement | null>(null);

function sync() {
  const d = dialog.value;
  if (!d) return;
  if (props.open && !d.open) d.showModal();
  if (!props.open && d.open) d.close();
}
onMounted(sync);
watch(() => props.open, sync);
</script>

<template>
  <dialog ref="dialog" :style="{ width: width ?? '480px' }" @close="emit('close')" @click.self="emit('close')">
    <div class="body">
      <header class="row">
        <h2>{{ title }}</h2>
        <span class="spacer" />
        <button class="btn sm" type="button" aria-label="Close" @click="emit('close')">✕</button>
      </header>
      <slot v-if="open" />
    </div>
  </dialog>
</template>

<style scoped>
dialog { border: 1px solid var(--border); border-radius: 10px; padding: 0; background: var(--surface); color: var(--text); max-width: calc(100vw - 32px); }
dialog::backdrop { background: rgb(0 0 0 / 35%); }
.body { padding: 16px 20px 20px; display: flex; flex-direction: column; gap: 14px; }
header h2 { margin: 0; }
</style>
