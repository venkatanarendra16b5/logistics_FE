<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { errorMessage } from '@/api/client';
import { useStores, useStoreNames } from '@/api/stores';
import type { TripStop } from '@/domain/types';
import { addressLine, formatDateTime, formatKm, formatMoney, humanize } from '@/domain/format';
import StatusBadge from '@/ui/StatusBadge.vue';
import QueryState from '@/ui/QueryState.vue';
import RouteMap from '@/ui/RouteMap.vue';
import ReasonDialog from '@/ui/ReasonDialog.vue';
import { notify } from '@/ui/toast';
import { useOrderActions } from '@/features/orders/api';
import { usePartners } from '@/features/partners/api';
import StopOutcomeDialog from './StopOutcomeDialog.vue';
import { useTrip, useTripActions, type StopOutcome } from './api';

const props = defineProps<{ id: number }>();
const q = useTrip(() => props.id);
const trip = computed(() => q.data.value);
const storeName = useStoreNames();
const { data: stores } = useStores();
const store = computed(() => stores.value?.find((s) => Number(s.id) === Number(trip.value?.store_id)));
const partners = usePartners(() => ({ storeId: trip.value ? Number(trip.value.store_id) : null }));
const partner = computed(() => partners.data.value?.find((p) => Number(p.id) === Number(trip.value?.partner_id)));
const actions = useTripActions();
const orderActions = useOrderActions();

const stops = computed(() => trip.value?.stops ?? []);
const liveStops = computed(() => stops.value.filter((s) => s.order_status !== 'CANCELLED'));
const unpacked = computed(() => liveStops.value.filter((s) => s.order_status === 'BATCHED'));
const done = computed(() => stops.value.filter((s) => s.status !== 'PENDING').length);
const codDue = computed(() => liveStops.value.filter((s) => s.payment_method === 'COD' && s.status === 'PENDING').reduce((a, s) => a + Number(s.grand_total), 0));

const points = computed(() =>
  stops.value.map((s) => ({
    id: s.id, lat: Number(s.latitude), lng: Number(s.longitude), label: String(s.sequence),
    tone: s.status === 'DELIVERED' ? ('done' as const) : s.status === 'FAILED' ? ('failed' as const) : ('pending' as const),
    title: `${s.sequence}. ${s.order_number} · ${addressLine(s.address_snapshot)}`,
  })),
);

const focusStops = ref(false);

// ---- partner assignment ----
const partnerChoice = ref<number | ''>('');
watch(trip, (t) => { partnerChoice.value = t?.partner_id ? Number(t.partner_id) : ''; }, { immediate: true });
const assignable = computed(() => (partners.data.value ?? []).filter((p) => p.is_available || Number(p.id) === Number(trip.value?.partner_id)));

async function assign() {
  if (partnerChoice.value === '') return;
  try {
    await actions.assign.mutateAsync({ tripId: props.id, partnerId: partnerChoice.value });
    notify('Partner assigned');
  } catch (e) {
    notify(errorMessage(e), 'error');
  }
}

async function packStop(s: TripStop) {
  try {
    await orderActions.pack.mutateAsync(Number(s.order_id));
    notify(`${s.order_number} packed`);
  } catch (e) {
    notify(errorMessage(e), 'error');
  }
}
async function packAll() {
  for (const s of unpacked.value) {
    try {
      await orderActions.pack.mutateAsync(Number(s.order_id));
    } catch (e) {
      notify(`${s.order_number}: ${errorMessage(e)}`, 'error');
      return;
    }
  }
  notify('All orders packed');
}

async function dispatchTrip() {
  try {
    await actions.dispatch.mutateAsync(props.id);
    notify(`Trip ${trip.value?.trip_number} dispatched`);
  } catch (e) {
    notify(errorMessage(e), 'error');
  }
}

// ---- stop outcome & returns ----
const activeStop = ref<TripStop | null>(null);
const stopError = ref('');
async function submitOutcome(outcome: StopOutcome) {
  if (!activeStop.value) return;
  stopError.value = '';
  try {
    await actions.completeStop.mutateAsync({ tripId: props.id, orderId: Number(activeStop.value.order_id), outcome });
    notify(outcome.delivered ? `${activeStop.value.order_number} delivered` : `${activeStop.value.order_number} marked failed`);
    activeStop.value = null;
  } catch (e) {
    stopError.value = errorMessage(e);
  }
}

const returning = ref<TripStop | null>(null);
const returnError = ref('');
async function confirmReturn(reason: string) {
  if (!returning.value) return;
  returnError.value = '';
  try {
    await orderActions.returnToStore.mutateAsync({ id: Number(returning.value.order_id), reason });
    notify(`${returning.value.order_number} returned to store`);
    returning.value = null;
  } catch (e) {
    returnError.value = errorMessage(e);
  }
}
</script>

<template>
  <div class="stack">
    <RouterLink to="/trips" class="small">← Trips</RouterLink>
    <QueryState :loading="q.isLoading.value" :error="q.error.value" :has-data="!!trip">
      <template v-if="trip">
        <header class="row">
          <h1 class="mono">{{ trip.trip_number }}</h1>
          <StatusBadge :status="trip.status" />
          <span class="muted">{{ storeName(trip.store_id) }} · {{ trip.delivery_date }} · {{ humanize(trip.slot_code) }}</span>
          <span class="spacer" />
          <template v-if="trip.status === 'PLANNED'">
            <button v-if="unpacked.length" class="btn" type="button" :disabled="orderActions.pack.isPending.value" @click="packAll">
              Pack all ({{ unpacked.length }})
            </button>
            <button
              class="btn primary"
              type="button"
              :disabled="!trip.partner_id || unpacked.length > 0 || actions.dispatch.isPending.value"
              :title="!trip.partner_id ? 'Assign a partner first' : unpacked.length ? 'Pack every order first' : ''"
              @click="dispatchTrip"
            >Dispatch trip</button>
          </template>
        </header>

        <div class="tiles">
          <div class="card"><span class="muted small">Stops</span><div class="big">{{ done }} / {{ stops.length }}</div><span class="muted small">completed</span></div>
          <div class="card"><span class="muted small">Planned distance</span><div class="big">{{ formatKm(trip.planned_distance_km) }}</div><span class="muted small">{{ trip.route_provider ?? '' }}</span></div>
          <div class="card"><span class="muted small">Cash to collect</span><div class="big">{{ formatMoney(codDue) }}</div><span class="muted small">pending COD stops</span></div>
          <div class="card">
            <span class="muted small">Partner</span>
            <template v-if="trip.status === 'PLANNED'">
              <div class="row assign">
                <select v-model="partnerChoice" aria-label="Delivery partner">
                  <option value="" disabled>Choose partner</option>
                  <option v-for="p in assignable" :key="p.id" :value="Number(p.id)">{{ p.full_name }} · {{ humanize(p.vehicle_type) }} · max {{ p.max_stops }}</option>
                </select>
                <button class="btn sm" type="button" :disabled="partnerChoice === '' || partnerChoice === Number(trip.partner_id) || actions.assign.isPending.value" @click="assign">Assign</button>
              </div>
            </template>
            <div v-else class="big name">{{ partner?.full_name ?? (trip.partner_id ? `#${trip.partner_id}` : '—') }}</div>
            <span v-if="partner" class="muted small">{{ partner.phone }} · {{ partner.vehicle_number ?? humanize(partner.vehicle_type) }}</span>
          </div>
        </div>

        <div class="layout">
          <section class="card">
            <div class="row">
              <h2>Route</h2>
              <span class="spacer" />
              <button class="btn sm" type="button" :aria-pressed="focusStops" @click="focusStops = !focusStops">{{ focusStops ? 'Show store' : 'Zoom to stops' }}</button>
            </div>
            <RouteMap :points="points" :depot="store ? { lat: Number(store.latitude), lng: Number(store.longitude) } : null" route :focus="focusStops" :height="360" />
            <p class="muted small legend">■ Store &nbsp; <span class="dot pending" /> Pending &nbsp; <span class="dot done" /> Delivered &nbsp; <span class="dot failed" /> Failed</p>
            <p class="muted small">Dispatched {{ formatDateTime(trip.dispatched_at) }} · Completed {{ formatDateTime(trip.completed_at) }}</p>
          </section>

          <section class="card flush">
            <h2>Stops</h2>
            <table class="data">
              <thead><tr><th>#</th><th>Order</th><th>Customer</th><th>Payment</th><th>Stop</th><th /></tr></thead>
              <tbody>
                <tr v-for="s in stops" :key="s.id">
                  <td>{{ s.sequence }}</td>
                  <td>
                    <RouterLink :to="`/orders/${s.order_id}`" class="mono">{{ s.order_number }}</RouterLink>
                    <div><StatusBadge :status="s.order_status" /></div>
                  </td>
                  <td>
                    {{ s.address_snapshot?.contactName }}
                    <div class="muted small">{{ addressLine(s.address_snapshot) }}</div>
                  </td>
                  <td>{{ s.payment_method }}<div class="muted small">{{ formatMoney(s.grand_total) }}</div></td>
                  <td>
                    <StatusBadge :status="s.status" />
                    <div v-if="s.failure_reason" class="muted small">{{ s.failure_reason }}</div>
                    <div v-if="s.otp_verified" class="muted small">OTP verified</div>
                  </td>
                  <td class="actions">
                    <button v-if="trip.status === 'PLANNED' && s.order_status === 'BATCHED'" class="btn sm" type="button" :disabled="orderActions.pack.isPending.value" @click="packStop(s)">Pack</button>
                    <button v-if="trip.status === 'DISPATCHED' && s.status === 'PENDING'" class="btn sm primary" type="button" @click="(activeStop = s), (stopError = '')">Record</button>
                    <button v-if="s.order_status === 'DELIVERY_FAILED'" class="btn sm" type="button" @click="(returning = s), (returnError = '')">Return</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        </div>
      </template>
    </QueryState>

    <StopOutcomeDialog :stop="activeStop" :busy="actions.completeStop.isPending.value" :error="stopError" @close="activeStop = null" @submit="submitOutcome" />
    <ReasonDialog
      :open="returning !== null"
      title="Return order to store"
      confirm-label="Return & restock"
      :busy="orderActions.returnToStore.isPending.value"
      :error="returnError"
      :presets="['Customer unavailable', 'Customer refused delivery']"
      @close="returning = null"
      @confirm="confirmReturn"
    />
  </div>
</template>

<style scoped>
.tiles { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
.big { font-size: 22px; font-weight: 650; font-variant-numeric: tabular-nums; }
.big.name { font-size: 17px; }
.assign { margin: 6px 0 2px; flex-wrap: nowrap; }
.assign select { flex: 1; min-width: 0; }
.layout { display: grid; gap: 16px; grid-template-columns: minmax(300px, 2fr) 3fr; align-items: start; }
@media (max-width: 1100px) { .layout { grid-template-columns: 1fr; } }
.legend { margin: 8px 0 0; }
.dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; }
.dot.pending { background: var(--info); }
.dot.done { background: var(--success); }
.dot.failed { background: var(--danger); }
.actions { white-space: nowrap; text-align: right; }
</style>
