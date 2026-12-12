<script setup lang="ts">
import { toasts } from './toast';
</script>

<template>
  <div class="host" aria-live="polite">
    <div v-for="t in toasts" :key="t.id" class="toast" :class="t.kind">{{ t.text }}</div>
  </div>
</template>

<style scoped>
.host { position: fixed; right: 16px; bottom: 16px; display: flex; flex-direction: column; gap: 8px; z-index: 100; max-width: 380px; }
.toast { padding: 10px 14px; border-radius: 8px; box-shadow: 0 4px 16px rgb(0 0 0 / 18%); font-weight: 550; }
.success { background: var(--primary); color: #fff; }
.error { background: var(--danger); color: #fff; }
</style>
