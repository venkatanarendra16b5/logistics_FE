<script setup lang="ts">
defineProps<{ label: string; value: string | number; hint?: string }>();
</script>

<template>
  <div class="card stat">
    <span class="label">{{ label }}</span>
    <span class="value">{{ value }}</span>
    <span v-if="hint" class="muted small">{{ hint }}</span>
  </div>
</template>

<style scoped>
.stat { display: flex; flex-direction: column; gap: 2px; }
.label { color: var(--muted); font-size: 12px; font-weight: 600; }
.value { font-size: 26px; font-weight: 650; font-variant-numeric: tabular-nums; }
</style>
