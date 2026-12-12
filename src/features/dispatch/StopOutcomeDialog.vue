<script setup lang="ts">
import { ref, watch } from 'vue';
import Modal from '@/ui/Modal.vue';
import type { TripStop } from '@/domain/types';
import { addressLine, formatMoney } from '@/domain/format';
import type { StopOutcome } from './api';

/** Records a stop on behalf of the partner: delivered (customer's OTP) or failed (reason). */
const props = defineProps<{ stop: TripStop | null; busy?: boolean; error?: string }>();
const emit = defineEmits<{ close: []; submit: [outcome: StopOutcome] }>();

const mode = ref<'delivered' | 'failed'>('delivered');
const otp = ref('');
const reason = ref('');
watch(() => props.stop, () => { mode.value = 'delivered'; otp.value = ''; reason.value = ''; });

const REASONS = ['Customer not available', 'Address not found', 'Customer refused', 'Vehicle breakdown'];

function submit() {
  emit('submit', mode.value === 'delivered' ? { delivered: true, otp: otp.value.trim() } : { delivered: false, reason: reason.value.trim() });
}
</script>

<template>
  <Modal :open="stop !== null" :title="stop ? `Stop ${stop.sequence} · ${stop.order_number}` : ''" @close="emit('close')">
    <form v-if="stop" class="stack" @submit.prevent="submit">
      <div class="small">
        {{ stop.address_snapshot?.contactName }} · {{ stop.address_snapshot?.contactPhone }}<br />
        <span class="muted">{{ addressLine(stop.address_snapshot) }}</span>
        <div v-if="stop.payment_method === 'COD'" class="cod">Collect {{ formatMoney(stop.grand_total) }} cash on delivery</div>
      </div>
      <div class="seg" role="radiogroup">
        <label :class="{ on: mode === 'delivered' }"><input v-model="mode" type="radio" value="delivered" /> Delivered</label>
        <label :class="{ on: mode === 'failed' }"><input v-model="mode" type="radio" value="failed" /> Failed</label>
      </div>
      <label v-if="mode === 'delivered'" class="field">
        Delivery OTP from the customer
        <input v-model="otp" inputmode="numeric" pattern="\d{4,6}" maxlength="6" required autocomplete="one-time-code" class="otp" />
      </label>
      <template v-else>
        <div class="row">
          <button v-for="r in REASONS" :key="r" type="button" class="btn sm" @click="reason = r">{{ r }}</button>
        </div>
        <label class="field">Reason <textarea v-model="reason" rows="2" required minlength="3" /></label>
      </template>
      <div v-if="error" class="error-box" role="alert">{{ error }}</div>
      <div class="row">
        <span class="spacer" />
        <button type="button" class="btn" @click="emit('close')">Back</button>
        <button type="submit" class="btn" :class="mode === 'delivered' ? 'primary' : 'danger'" :disabled="busy">
          {{ mode === 'delivered' ? 'Confirm delivery' : 'Record failure' }}
        </button>
      </div>
    </form>
  </Modal>
</template>

<style scoped>
.cod { margin-top: 6px; color: var(--warning); font-weight: 600; }
.seg { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
.seg label { padding: 8px; text-align: center; cursor: pointer; font-weight: 550; }
.seg label.on { background: var(--primary-soft); color: var(--primary); }
.seg input { position: absolute; opacity: 0; pointer-events: none; }
.otp { font-size: 22px !important; letter-spacing: 8px; text-align: center; }
</style>
