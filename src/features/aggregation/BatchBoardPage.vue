<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useSession } from '@/auth/session';
import { useStoreNames } from '@/api/stores';
import { errorMessage } from '@/api/client';
import type { Batch } from '@/domain/types';
import { addDays, formatMoney, formatTime, humanize, localDate, plural } from '@/domain/format';
import QueryState from '@/ui/QueryState.vue';
import { notify } from '@/ui/toast';
import PlanTripDialog from '@/features/dispatch/PlanTripDialog.vue';
import BatchDetailDialog from './BatchDetailDialog.vue';
import { useBatches, useFreezeBatch } from './api';

const COLUMNS = ['OPEN', 'FROZEN', 'ASSIGNED', 'OUT_FOR_DELIVERY', 'COMPLETED'] as const;
const HINTS: Record<string, string> = {
  OPEN: 'Accepting nearby orders',
  FROZEN: 'Ready to plan into a trip',
  ASSIGNED: 'On a planned trip',
  OUT_FOR_DELIVERY: 'Trip on the road',
  COMPLETED: 'All stops done',
};

const session = useSession();
const storeName = useStoreNames();
const today = localDate();
const tomorrow = addDays(today, 1);
const date = ref(today);
const batches = useBatches(() => ({ storeId: session.storeId, deliveryDate: date.value || undefined }));
const freeze = useFreezeBatch();

const byStatus = computed(() => {
  const m: Record<string, Batch[]> = {};
  for (const c of COLUMNS) m[c] = [];
  for (const b of batches.data.value ?? []) m[b.status]?.push(b);
  return m;
});

const selected = ref<Set<number>>(new Set());
watch([date, () => session.storeId], () => selected.value.clear());
const selectedBatches = computed(() => (byStatus.value.FROZEN ?? []).filter((b) => selected.value.has(Number(b.id))));
function toggle(b: Batch) {
  const id = Number(b.id);
  if (selected.value.has(id)) selected.value.delete(id);
  else selected.value.add(id);
}

const detailId = ref<number | null>(null);
const planning = ref(false);

async function freezeBatch(b: Batch) {
  try {
    await freeze.mutateAsync(Number(b.id));
    notify(`Batch ${b.batch_number} frozen`);
  } catch (e) {
    notify(errorMessage(e), 'error');
  }
}
</script>

<template>
  <div class="stack">
    <header class="row">
      <h1>Aggregation board</h1>
      <span class="spacer" />
      <button class="btn" type="button" :class="{ on: date === today }" @click="date = today">Today</button>
      <button class="btn" type="button" :class="{ on: date === tomorrow }" @click="date = tomorrow">Tomorrow</button>
      <label class="field">Delivery date <input v-model="date" type="date" /></label>
      <button class="btn primary" type="button" :disabled="!selectedBatches.length" @click="planning = true">
        Plan trip{{ selectedBatches.length ? ` (${selectedBatches.length})` : '' }}
      </button>
    </header>
    <p class="muted" style="margin: 0">Village orders within the cluster radius share a batch until it freezes. Select frozen batches with the same slot to plan a trip.</p>

    <QueryState :loading="batches.isLoading.value" :error="batches.error.value" :has-data="!!batches.data.value">
      <div class="board">
        <section v-for="col in COLUMNS" :key="col" class="column">
          <header>
            <strong>{{ humanize(col) }}</strong>
            <span class="count">{{ byStatus[col]?.length ?? 0 }}</span>
            <div class="muted small">{{ HINTS[col] }}</div>
          </header>
          <article
            v-for="b in byStatus[col]"
            :key="b.id"
            class="batch"
            :class="{ selected: selected.has(Number(b.id)) }"
            tabindex="0"
            @click="detailId = Number(b.id)"
            @keydown.enter="detailId = Number(b.id)"
          >
            <div class="row">
              <input
                v-if="col === 'FROZEN'"
                type="checkbox"
                :checked="selected.has(Number(b.id))"
                :aria-label="`Select batch ${b.batch_number}`"
                @click.stop
                @change="toggle(b)"
              />
              <span class="mono">{{ b.batch_number }}</span>
              <span class="spacer" />
              <span class="zone small">{{ humanize(b.zone_type) }}</span>
            </div>
            <div class="small muted">{{ storeName(b.store_id) }} · {{ humanize(b.slot_code) }}</div>
            <div class="row small">
              <strong>{{ plural(b.order_count, 'order') }}</strong>
              <span class="spacer" />
              <span>{{ formatMoney(b.total_value) }}</span>
            </div>
            <div v-if="col === 'OPEN'" class="row small">
              <span class="muted">Freezes {{ formatTime(b.freeze_at) }}</span>
              <span class="spacer" />
              <button class="btn sm" type="button" :disabled="freeze.isPending.value" @click.stop="freezeBatch(b)">Freeze now</button>
            </div>
          </article>
          <p v-if="!byStatus[col]?.length" class="muted small none">None</p>
        </section>
      </div>
    </QueryState>

    <BatchDetailDialog :batch-id="detailId" @close="detailId = null" />
    <PlanTripDialog :open="planning" :batches="selectedBatches" @close="planning = false" @planned="(planning = false), selected.clear()" />
  </div>
</template>

<style scoped>
.board { display: grid; grid-template-columns: repeat(5, minmax(200px, 1fr)); gap: 12px; overflow-x: auto; padding-bottom: 8px; }
.column { background: var(--surface-2); border-radius: var(--radius); padding: 10px; display: flex; flex-direction: column; gap: 8px; min-height: 240px; }
.column > header { padding: 2px 4px 6px; }
.count { margin-left: 6px; background: var(--surface); border-radius: 999px; padding: 0 8px; font-size: 12px; font-weight: 600; }
.batch { background: var(--surface); border: 1px solid var(--border); border-radius: 6px; padding: 10px; display: flex; flex-direction: column; gap: 6px; cursor: pointer; }
.batch:hover { border-color: color-mix(in srgb, var(--primary) 45%, var(--border)); }
.batch.selected { border-color: var(--primary); box-shadow: 0 0 0 1px var(--primary); }
.zone { background: var(--surface-2); border-radius: 4px; padding: 0 6px; }
.btn.on { background: var(--primary-soft); color: var(--primary); border-color: var(--primary); }
.none { text-align: center; margin: 12px 0; }
</style>
