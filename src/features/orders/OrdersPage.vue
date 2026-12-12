<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSession } from '@/auth/session';
import { useStoreNames } from '@/api/stores';
import { formatDateTime, formatMoney, humanize } from '@/domain/format';
import { ORDER_STATUSES } from '@/domain/status';
import StatusBadge from '@/ui/StatusBadge.vue';
import QueryState from '@/ui/QueryState.vue';
import EmptyState from '@/ui/EmptyState.vue';
import { useOrders } from './api';

const PAGE = 50;
const route = useRoute();
const router = useRouter();
const session = useSession();
const storeName = useStoreNames();

// Filters live in the URL so a filtered list can be shared or reloaded.
const filter = reactive({
  status: typeof route.query.status === 'string' ? route.query.status : '',
  deliveryDate: typeof route.query.date === 'string' ? route.query.date : '',
  page: Number(route.query.page) || 0,
});
watch(() => [filter.status, filter.deliveryDate], () => (filter.page = 0));
watch(filter, () => router.replace({ query: { status: filter.status || undefined, date: filter.deliveryDate || undefined, page: filter.page || undefined } }));

const orders = useOrders(() => ({ status: filter.status || undefined, deliveryDate: filter.deliveryDate || undefined, limit: PAGE, offset: filter.page * PAGE }));

// The API scopes orders to the user's permitted stores; narrow to the selected store here.
const rows = computed(() => (orders.data.value ?? []).filter((o) => !session.storeId || Number(o.store_id) === session.storeId));
const hasNext = computed(() => (orders.data.value?.length ?? 0) === PAGE);
</script>

<template>
  <div class="stack">
    <header class="row"><h1>Orders</h1></header>

    <div class="filters">
      <label class="field">
        Status
        <select v-model="filter.status">
          <option value="">All statuses</option>
          <option v-for="s in ORDER_STATUSES" :key="s" :value="s">{{ humanize(s) }}</option>
        </select>
      </label>
      <label class="field">Delivery date <input v-model="filter.deliveryDate" type="date" /></label>
      <button v-if="filter.status || filter.deliveryDate" class="btn" type="button" @click="(filter.status = ''), (filter.deliveryDate = '')">Clear</button>
    </div>

    <section class="card flush">
      <QueryState :loading="orders.isLoading.value" :error="orders.error.value" :has-data="!!orders.data.value">
        <EmptyState v-if="!rows.length" title="No orders match these filters" />
        <table v-else class="data">
          <thead>
            <tr>
              <th>Order</th><th>Status</th><th>Store</th><th>Zone</th><th>Customer address</th><th>Delivery</th><th>Payment</th><th class="num">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in rows" :key="o.id" class="clickable" @click="router.push(`/orders/${o.id}`)">
              <td><RouterLink :to="`/orders/${o.id}`" class="mono" @click.stop>{{ o.order_number }}</RouterLink><div class="muted small">{{ formatDateTime(o.placed_at) }}</div></td>
              <td><StatusBadge :status="o.status" /></td>
              <td>{{ storeName(o.store_id) }}</td>
              <td>{{ humanize(o.zone_type) }}</td>
              <td>
                {{ o.address_snapshot?.contactName ?? '—' }}
                <div class="muted small">{{ o.address_snapshot?.locality || o.address_snapshot?.city }}</div>
              </td>
              <td>{{ o.delivery_date }}<div class="muted small">{{ humanize(o.delivery_slot_code) }}</div></td>
              <td>{{ o.payment_method }}<div class="small"><StatusBadge :status="o.payment_status" /></div></td>
              <td class="num">{{ formatMoney(o.grand_total) }}</td>
            </tr>
          </tbody>
        </table>
      </QueryState>
    </section>

    <div class="row">
      <span class="muted small">Page {{ filter.page + 1 }}</span>
      <span class="spacer" />
      <button class="btn" type="button" :disabled="filter.page === 0" @click="filter.page--">Previous</button>
      <button class="btn" type="button" :disabled="!hasNext" @click="filter.page++">Next</button>
    </div>
  </div>
</template>
