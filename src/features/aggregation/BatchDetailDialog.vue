<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { errorMessage } from '@/api/client';
import { useStores } from '@/api/stores';
import { addressLine, formatDateTime, formatMoney, humanize, plural } from '@/domain/format';
import Modal from '@/ui/Modal.vue';
import RouteMap from '@/ui/RouteMap.vue';
import StatusBadge from '@/ui/StatusBadge.vue';
import QueryState from '@/ui/QueryState.vue';
import { notify } from '@/ui/toast';
import { useBatch, useFreezeBatch } from './api';

const props = defineProps<{ batchId: number | null }>();
const emit = defineEmits<{ close: [] }>();
const router = useRouter();
const q = useBatch(() => props.batchId);
const freeze = useFreezeBatch();
const { data: stores } = useStores();
const batch = computed(() => q.data.value);
const store = computed(() => stores.value?.find((s) => Number(s.id) === Number(batch.value?.store_id)));

const points = computed(() =>
  (batch.value?.orders ?? []).map((o, i) => ({
    id: o.id, lat: Number(o.delivery_latitude), lng: Number(o.delivery_longitude), label: String(i + 1),
    title: `${o.order_number} · ${addressLine(o.address_snapshot)}`,
  })),
);

async function doFreeze() {
  if (!batch.value) return;
  try {
    await freeze.mutateAsync(Number(batch.value.id));
    notify(`Batch ${batch.value.batch_number} frozen`);
  } catch (e) {
    notify(errorMessage(e), 'error');
  }
}
</script>

<template>
  <Modal :open="batchId !== null" :title="batch ? `Batch ${batch.batch_number}` : 'Batch'" width="760px" @close="emit('close')">
    <QueryState :loading="q.isLoading.value" :error="q.error.value" :has-data="!!batch">
      <div v-if="batch" class="stack">
        <div class="row">
          <StatusBadge :status="batch.status" />
          <span>{{ humanize(batch.zone_type) }} · {{ batch.delivery_date }} · {{ humanize(batch.slot_code) }}</span>
          <span class="muted">· {{ plural(batch.order_count, 'order') }} · {{ formatMoney(batch.total_value) }}</span>
          <span class="spacer" />
          <button v-if="batch.status === 'OPEN'" class="btn primary" type="button" :disabled="freeze.isPending.value" @click="doFreeze">Freeze now</button>
        </div>
        <p class="muted small" style="margin: 0">
          <template v-if="batch.status === 'OPEN'">Accepting nearby orders until {{ formatDateTime(batch.freeze_at) }}. </template>
          <template v-else-if="batch.frozen_at">Frozen {{ formatDateTime(batch.frozen_at) }}. </template>
          Cluster radius {{ batch.cluster_radius_km }} km.
        </p>
        <RouteMap
          :points="points"
          :depot="store ? { lat: Number(store.latitude), lng: Number(store.longitude) } : null"
          :circle="{ lat: Number(batch.anchor_latitude), lng: Number(batch.anchor_longitude), radiusKm: Number(batch.cluster_radius_km) }"
          :height="260"
        />
        <table class="data">
          <thead><tr><th>#</th><th>Order</th><th>Status</th><th>Address</th><th class="num">Total</th></tr></thead>
          <tbody>
            <tr v-for="(o, i) in batch.orders" :key="o.id" class="clickable" @click="router.push(`/orders/${o.id}`)">
              <td>{{ i + 1 }}</td>
              <td class="mono">{{ o.order_number }}</td>
              <td><StatusBadge :status="o.status" /></td>
              <td>{{ addressLine(o.address_snapshot) }}</td>
              <td class="num">{{ formatMoney(o.grand_total) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </QueryState>
  </Modal>
</template>
