<script setup lang="ts">
import { computed, ref } from 'vue';
import { useSession } from '@/auth/session';
import { useStoreNames } from '@/api/stores';
import { addDays, formatMoney, humanize, localDate } from '@/domain/format';
import { BATCH_STATUSES, ORDER_STATUSES } from '@/domain/status';
import StatCard from '@/ui/StatCard.vue';
import QueryState from '@/ui/QueryState.vue';
import EmptyState from '@/ui/EmptyState.vue';
import { useDashboard, useDeliveryPerformance } from './api';

const session = useSession();
const storeName = useStoreNames();
const date = ref(localDate());
const dash = useDashboard(date);

const weekAgo = computed(() => addDays(date.value, -6));
const perf = useDeliveryPerformance(() => ({ from: weekAgo.value, to: date.value, storeId: session.storeId }));

const countOf = (rows: { status: string; count: number }[] | undefined, s: string) => Number(rows?.find((r) => r.status === s)?.count ?? 0);

/** One bar per status in lifecycle order; statuses with zero rows are dropped. */
function bars(rows: { status: string; count: number }[] | undefined, order: readonly string[]) {
  const list = order.map((s) => ({ status: s, count: countOf(rows, s) })).filter((r) => r.count > 0);
  const max = Math.max(1, ...list.map((r) => r.count));
  return list.map((r) => ({ ...r, pct: (r.count / max) * 100 }));
}
const orderBars = computed(() => bars(dash.data.value?.ordersByStatus, ORDER_STATUSES));
const batchBars = computed(() => bars(dash.data.value?.batchesByStatus, BATCH_STATUSES));
const ordersForDate = computed(() => (dash.data.value?.ordersByStatus ?? []).reduce((a, r) => a + Number(r.count), 0));
const alertTotal = computed(() => (dash.data.value?.openAlerts ?? []).reduce((a, r) => a + Number(r.count), 0));

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : '—');
</script>

<template>
  <div class="stack">
    <header class="row">
      <h1>Dashboard</h1>
      <span class="spacer" />
      <label class="field">Delivery date <input v-model="date" type="date" /></label>
    </header>

    <QueryState :loading="dash.isLoading.value" :error="dash.error.value" :has-data="!!dash.data.value">
      <template v-if="dash.data.value">
        <div class="tiles">
          <StatCard label="Orders placed" :value="dash.data.value.placedToday.orders" hint="placed on this date" />
          <StatCard label="Revenue" :value="formatMoney(dash.data.value.placedToday.revenue)" hint="excl. cancelled & unpaid" />
          <StatCard label="Orders for delivery" :value="ordersForDate" hint="scheduled on this date" />
          <StatCard label="Out for delivery" :value="countOf(dash.data.value.ordersByStatus, 'OUT_FOR_DELIVERY')" />
          <StatCard label="Delivered" :value="countOf(dash.data.value.ordersByStatus, 'DELIVERED')" />
          <StatCard label="Open stock alerts" :value="alertTotal" />
        </div>

        <div class="grid-2">
          <section class="card">
            <h2>Orders by status</h2>
            <EmptyState v-if="!orderBars.length" title="No orders scheduled for this date" />
            <ul v-else class="bars">
              <li v-for="b in orderBars" :key="b.status" :title="`${humanize(b.status)}: ${b.count}`">
                <span class="bar-label">{{ humanize(b.status) }}</span>
                <span class="track"><span class="fill" :style="{ width: `${b.pct}%` }" /></span>
                <span class="num">{{ b.count }}</span>
              </li>
            </ul>
          </section>
          <section class="card">
            <h2>Delivery batches by status</h2>
            <EmptyState v-if="!batchBars.length" title="No batches for this date" />
            <ul v-else class="bars">
              <li v-for="b in batchBars" :key="b.status" :title="`${humanize(b.status)}: ${b.count}`">
                <span class="bar-label">{{ humanize(b.status) }}</span>
                <span class="track"><span class="fill" :style="{ width: `${b.pct}%` }" /></span>
                <span class="num">{{ b.count }}</span>
              </li>
            </ul>
          </section>
        </div>
      </template>
    </QueryState>

    <section class="card flush">
      <h2>Delivery performance · last 7 days</h2>
      <QueryState :loading="perf.isLoading.value" :error="perf.error.value" :has-data="!!perf.data.value">
        <EmptyState v-if="!perf.data.value?.length" title="No completed deliveries in this period" />
        <table v-else class="data">
          <thead>
            <tr><th>Store</th><th>Zone</th><th class="num">Delivered</th><th class="num">On time</th><th class="num">Failed / returned</th><th class="num">Success rate</th></tr>
          </thead>
          <tbody>
            <tr v-for="r in perf.data.value" :key="`${r.store_id}-${r.zone_type}`">
              <td>{{ storeName(r.store_id) }}</td>
              <td>{{ humanize(r.zone_type) }}</td>
              <td class="num">{{ r.delivered }}</td>
              <td class="num">{{ pct(r.on_time, r.delivered) }}</td>
              <td class="num">{{ r.failed }}</td>
              <td class="num">{{ pct(r.delivered, r.delivered + r.failed) }}</td>
            </tr>
          </tbody>
        </table>
      </QueryState>
    </section>
  </div>
</template>

<style scoped>
.tiles { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); margin-bottom: 16px; }
.bars { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.bars li { display: grid; grid-template-columns: 150px 1fr 40px; gap: 10px; align-items: center; }
.bar-label { font-size: 13px; }
.track { height: 12px; }
.fill { display: block; height: 100%; min-width: 2px; background: var(--primary); border-radius: 0 4px 4px 0; }
</style>
