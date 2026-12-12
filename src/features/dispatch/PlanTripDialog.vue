<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { errorMessage } from '@/api/client';
import type { Batch } from '@/domain/types';
import { formatMoney, humanize, plural } from '@/domain/format';
import Modal from '@/ui/Modal.vue';
import { notify } from '@/ui/toast';
import { usePartners } from '@/features/partners/api';
import { useTripActions } from './api';

/** Turns selected FROZEN batches into one trip with an optimised route; a partner can be assigned now or later. */
const props = defineProps<{ open: boolean; batches: Batch[] }>();
const emit = defineEmits<{ close: []; planned: [] }>();
const router = useRouter();

const storeId = computed(() => Number(props.batches[0]?.store_id ?? 0));
const partners = usePartners(() => ({ storeId: storeId.value || null, available: true }));
const { plan } = useTripActions();
const partnerId = ref<number | ''>('');
const error = ref('');
watch(() => props.open, (o) => { if (o) { partnerId.value = ''; error.value = ''; } });

const orderCount = computed(() => props.batches.reduce((a, b) => a + Number(b.order_count), 0));
const total = computed(() => props.batches.reduce((a, b) => a + Number(b.total_value), 0));

/** The backend rejects mixed stores or slots; say so before the request. */
const problem = computed(() => {
  const [first] = props.batches;
  if (!first) return 'Select at least one frozen batch.';
  if (props.batches.some((b) => Number(b.store_id) !== Number(first.store_id))) return 'All batches in a trip must belong to the same store.';
  if (props.batches.some((b) => b.delivery_date !== first.delivery_date || b.slot_code !== first.slot_code)) return 'All batches in a trip must share delivery date and slot.';
  return '';
});
const selectedPartner = computed(() => partners.data.value?.find((p) => Number(p.id) === partnerId.value));
const overCapacity = computed(() => !!selectedPartner.value && orderCount.value > selectedPartner.value.max_stops);

async function submit() {
  error.value = '';
  try {
    const trip = await plan.mutateAsync({ storeId: storeId.value, batchIds: props.batches.map((b) => Number(b.id)), partnerId: partnerId.value === '' ? null : partnerId.value });
    notify(`Trip ${trip.trip_number} planned with ${trip.stops.length} stops`);
    emit('planned');
    router.push(`/trips/${trip.id}`);
  } catch (e) {
    error.value = errorMessage(e);
  }
}
</script>

<template>
  <Modal :open="open" title="Plan delivery trip" width="520px" @close="emit('close')">
    <div class="stack">
      <div v-if="problem" class="error-box">{{ problem }}</div>
      <template v-else>
        <p class="summary">
          <strong>{{ plural(batches.length, 'batch', 'batches') }}</strong> · <strong>{{ plural(orderCount, 'order') }}</strong> · {{ formatMoney(total) }}
          <br />
          <span class="muted">{{ batches[0]?.delivery_date }} · {{ humanize(batches[0]?.slot_code) }}</span>
        </p>
        <label class="field">
          Delivery partner (optional)
          <select v-model="partnerId">
            <option value="">Assign later</option>
            <option v-for="p in partners.data.value" :key="p.id" :value="Number(p.id)">
              {{ p.full_name }} · {{ humanize(p.vehicle_type) }} · max {{ p.max_stops }} stops
            </option>
          </select>
        </label>
        <p v-if="partners.data.value && !partners.data.value.length" class="muted small">No available partners at this store right now.</p>
        <div v-if="overCapacity" class="error-box">{{ selectedPartner?.full_name }} can take at most {{ selectedPartner?.max_stops }} stops.</div>
        <p class="muted small">Stops are sequenced by the route optimiser. Orders must be packed before the trip can be dispatched.</p>
      </template>
      <div v-if="error" class="error-box" role="alert">{{ error }}</div>
      <div class="row">
        <span class="spacer" />
        <button class="btn" type="button" @click="emit('close')">Cancel</button>
        <button class="btn primary" type="button" :disabled="!!problem || overCapacity || plan.isPending.value" @click="submit">
          {{ plan.isPending.value ? 'Planning…' : 'Plan trip' }}
        </button>
      </div>
    </div>
  </Modal>
</template>

<style scoped>
.summary { margin: 0; }
</style>
