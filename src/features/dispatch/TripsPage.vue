<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useSession } from '@/auth/session';
import { useStoreNames } from '@/api/stores';
import { formatDateTime, formatKm, humanize } from '@/domain/format';
import { TRIP_STATUSES } from '@/domain/status';
import StatusBadge from '@/ui/StatusBadge.vue';
import QueryState from '@/ui/QueryState.vue';
import EmptyState from '@/ui/EmptyState.vue';
import { usePartners } from '@/features/partners/api';
import { useTrips } from './api';

const router = useRouter();
const session = useSession();
const storeName = useStoreNames();
const date = ref('');
const status = ref('');
const trips = useTrips(() => ({ storeId: session.storeId, deliveryDate: date.value || undefined, status: status.value || undefined }));
const partners = usePartners(() => ({ storeId: session.storeId }));
const partnerName = computed(() => {
  const m = new Map((partners.data.value ?? []).map((p) => [Number(p.id), p.full_name]));
  return (id: number | null) => (id == null ? null : (m.get(Number(id)) ?? `Partner #${id}`));
});
</script>

<template>
  <div class="stack">
    <header class="row">
      <h1>Trips</h1>
      <span class="spacer" />
      <RouterLink to="/batches" class="btn primary">Plan from batches</RouterLink>
    </header>
    <div class="filters">
      <label class="field">
        Status
        <select v-model="status">
          <option value="">All statuses</option>
          <option v-for="s in TRIP_STATUSES" :key="s" :value="s">{{ humanize(s) }}</option>
        </select>
      </label>
      <label class="field">Delivery date <input v-model="date" type="date" /></label>
    </div>
    <section class="card flush">
      <QueryState :loading="trips.isLoading.value" :error="trips.error.value" :has-data="!!trips.data.value">
        <EmptyState v-if="!trips.data.value?.length" title="No trips yet" hint="Freeze batches on the aggregation board, then plan a trip from them." />
        <table v-else class="data">
          <thead><tr><th>Trip</th><th>Status</th><th>Store</th><th>Delivery</th><th>Partner</th><th class="num">Distance</th><th>Dispatched</th></tr></thead>
          <tbody>
            <tr v-for="t in trips.data.value" :key="t.id" class="clickable" @click="router.push(`/trips/${t.id}`)">
              <td><RouterLink :to="`/trips/${t.id}`" class="mono" @click.stop>{{ t.trip_number }}</RouterLink></td>
              <td><StatusBadge :status="t.status" /></td>
              <td>{{ storeName(t.store_id) }}</td>
              <td>{{ t.delivery_date }} · {{ humanize(t.slot_code) }}</td>
              <td>
                <span v-if="t.partner_id">{{ partnerName(t.partner_id) }}</span>
                <span v-else class="unassigned">Unassigned</span>
              </td>
              <td class="num">{{ formatKm(t.planned_distance_km) }}</td>
              <td>{{ formatDateTime(t.dispatched_at) }}</td>
            </tr>
          </tbody>
        </table>
      </QueryState>
    </section>
  </div>
</template>

<style scoped>
.unassigned { color: var(--warning); font-weight: 600; }
</style>
