<script setup lang="ts">
import { computed } from 'vue';
import { toneOf } from '@/domain/status';
import { humanize } from '@/domain/format';

const props = defineProps<{ status: string }>();
const tone = computed(() => toneOf(props.status));
</script>

<template>
  <span class="badge" :class="tone">{{ humanize(status) }}</span>
</template>

<style scoped>
.badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; white-space: nowrap; }
.neutral { background: var(--surface-2); color: var(--muted); }
.info { background: var(--info-soft); color: var(--info); }
.warning { background: var(--warning-soft); color: var(--warning); }
.success { background: var(--success-soft); color: var(--success); }
.danger { background: var(--danger-soft); color: var(--danger); }
.accent { background: var(--accent-soft); color: var(--accent); }
</style>
