<script setup lang="ts">
import { errorMessage } from '@/api/client';

/** Loading / error wrapper for a TanStack query. Renders the default slot once data exists. */
defineProps<{ loading: boolean; error: unknown; hasData: boolean }>();
</script>

<template>
  <div v-if="error && !hasData" class="error-box" role="alert">{{ errorMessage(error) }}</div>
  <div v-else-if="loading && !hasData" class="muted pad">Loading…</div>
  <slot v-else />
</template>

<style scoped>
.pad { padding: 24px 16px; }
</style>
