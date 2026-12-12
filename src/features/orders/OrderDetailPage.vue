<script setup lang="ts">
import { computed, ref } from 'vue';
import { useSession } from '@/auth/session';
import { PERMS } from '@/auth/permissions';
import { useStoreNames } from '@/api/stores';
import { errorMessage } from '@/api/client';
import { addressLine, formatDateTime, formatKm, formatMoney, formatTime, humanize } from '@/domain/format';
import { canCancel, canPack, canReturn } from '@/domain/status';
import StatusBadge from '@/ui/StatusBadge.vue';
import QueryState from '@/ui/QueryState.vue';
import ReasonDialog from '@/ui/ReasonDialog.vue';
import RouteMap from '@/ui/RouteMap.vue';
import { notify } from '@/ui/toast';
import { useStores } from '@/api/stores';
import { useOrder, useOrderActions } from './api';

const props = defineProps<{ id: number }>();
const session = useSession();
const storeName = useStoreNames();
const { data: stores } = useStores();
const q = useOrder(() => props.id);
const order = computed(() => q.data.value);
const actions = useOrderActions();

const canManage = computed(() => !!order.value && session.can(PERMS.ORDERS_MANAGE, Number(order.value.store_id)));
const canDispatch = computed(() => !!order.value && session.can(PERMS.DISPATCH_MANAGE, Number(order.value.store_id)));
const store = computed(() => stores.value?.find((s) => Number(s.id) === Number(order.value?.store_id)));

const dialog = ref<'cancel' | 'return' | null>(null);
const dialogError = ref('');

async function pack() {
  try {
    await actions.pack.mutateAsync(props.id);
    notify(`Order ${order.value?.order_number} packed`);
  } catch (e) {
    notify(errorMessage(e), 'error');
  }
}

async function confirmReason(reason: string) {
  dialogError.value = '';
  try {
    if (dialog.value === 'cancel') await actions.cancel.mutateAsync({ id: props.id, reason });
    else await actions.returnToStore.mutateAsync({ id: props.id, reason });
    notify(dialog.value === 'cancel' ? 'Order cancelled' : 'Order returned to store');
    dialog.value = null;
  } catch (e) {
    dialogError.value = errorMessage(e);
  }
}
</script>

<template>
  <div class="stack">
    <RouterLink to="/orders" class="small">← Orders</RouterLink>
    <QueryState :loading="q.isLoading.value" :error="q.error.value" :has-data="!!order">
      <template v-if="order">
        <header class="row">
          <h1 class="mono">{{ order.order_number }}</h1>
          <StatusBadge :status="order.status" />
          <span class="spacer" />
          <button v-if="canManage && canPack(order.status)" class="btn primary" type="button" :disabled="actions.pack.isPending.value" @click="pack">Mark packed</button>
          <button v-if="canDispatch && canReturn(order.status)" class="btn" type="button" @click="(dialog = 'return'), (dialogError = '')">Return to store</button>
          <button v-if="canManage && canCancel(order.status)" class="btn danger" type="button" @click="(dialog = 'cancel'), (dialogError = '')">Cancel order</button>
        </header>

        <div class="grid-2">
          <section class="card">
            <h2>Delivery</h2>
            <dl class="kv">
              <dt>Store</dt><dd>{{ storeName(order.store_id) }}</dd>
              <dt>Zone</dt><dd>{{ humanize(order.zone_type) }} · {{ formatKm(order.distance_km) }} from store</dd>
              <dt>Slot</dt><dd>{{ order.delivery_date }} · {{ humanize(order.delivery_slot_code) }} ({{ formatTime(order.slot_start) }}–{{ formatTime(order.slot_end) }})</dd>
              <dt>Contact</dt><dd>{{ order.address_snapshot?.contactName }} · {{ order.address_snapshot?.contactPhone }}</dd>
              <dt>Address</dt><dd>{{ addressLine(order.address_snapshot) }}</dd>
              <dt>Batch</dt><dd>{{ order.delivery_batch_id ? `#${order.delivery_batch_id}` : '—' }}</dd>
              <dt v-if="order.notes">Notes</dt><dd v-if="order.notes">{{ order.notes }}</dd>
              <dt v-if="order.cancel_reason">Cancel reason</dt><dd v-if="order.cancel_reason">{{ order.cancel_reason }}</dd>
            </dl>
            <RouteMap
              :height="200"
              :depot="store ? { lat: Number(store.latitude), lng: Number(store.longitude) } : null"
              :points="[{ id: order.id, lat: Number(order.delivery_latitude), lng: Number(order.delivery_longitude), label: '1', title: addressLine(order.address_snapshot) }]"
              route
            />
          </section>

          <section class="card">
            <h2>Status timeline</h2>
            <ol class="timeline">
              <li v-for="h in order.history" :key="h.id">
                <StatusBadge :status="h.to_status" />
                <span class="muted small">{{ formatDateTime(h.created_at) }}</span>
                <div v-if="h.reason" class="small">{{ h.reason }}</div>
              </li>
            </ol>
          </section>
        </div>

        <section class="card flush">
          <h2>Items</h2>
          <table class="data">
            <thead><tr><th>Product</th><th>SKU</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Line total</th></tr></thead>
            <tbody>
              <tr v-for="i in order.items" :key="i.id">
                <td>{{ i.product_name }}</td>
                <td class="mono muted">{{ i.sku }}</td>
                <td class="num">{{ i.quantity }}</td>
                <td class="num">{{ formatMoney(i.unit_price) }}</td>
                <td class="num">{{ formatMoney(i.line_total) }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr><td colspan="4" class="num muted">Subtotal</td><td class="num">{{ formatMoney(order.subtotal) }}</td></tr>
              <tr v-if="order.discount_total"><td colspan="4" class="num muted">Discount</td><td class="num">−{{ formatMoney(order.discount_total) }}</td></tr>
              <tr v-if="order.delivery_charge"><td colspan="4" class="num muted">Delivery</td><td class="num">{{ formatMoney(order.delivery_charge) }}</td></tr>
              <tr><td colspan="4" class="num"><strong>Total</strong> <span class="muted small">({{ order.payment_method }}, {{ humanize(order.payment_status) }})</span></td><td class="num"><strong>{{ formatMoney(order.grand_total) }}</strong></td></tr>
            </tfoot>
          </table>
        </section>
      </template>
    </QueryState>

    <ReasonDialog
      :open="dialog !== null"
      :title="dialog === 'cancel' ? 'Cancel order' : 'Return order to store'"
      :confirm-label="dialog === 'cancel' ? 'Cancel order' : 'Return & restock'"
      :danger="dialog === 'cancel'"
      :busy="actions.cancel.isPending.value || actions.returnToStore.isPending.value"
      :error="dialogError"
      :presets="dialog === 'cancel' ? ['Out of stock', 'Customer request', 'Address unreachable'] : ['Customer unavailable', 'Customer refused delivery']"
      @close="dialog = null"
      @confirm="confirmReason"
    />
  </div>
</template>

<style scoped>
.kv { display: grid; grid-template-columns: 110px 1fr; gap: 6px 12px; margin: 0 0 14px; }
.kv dt { color: var(--muted); font-size: 13px; }
.kv dd { margin: 0; }
.timeline { list-style: none; margin: 0; padding: 0 0 0 14px; border-left: 2px solid var(--border); display: flex; flex-direction: column; gap: 12px; }
.timeline li { position: relative; display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; }
.timeline li::before { content: ''; position: absolute; left: -20px; top: 7px; width: 10px; height: 10px; border-radius: 50%; background: var(--primary); }
.timeline li > div { flex-basis: 100%; }
tfoot td { border-bottom: 0; padding-top: 6px; padding-bottom: 6px; }
</style>
