<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useSession } from '@/auth/session';
import { PERMS, permittedStores } from '@/auth/permissions';
import { useStores, useStoreNames } from '@/api/stores';
import { errorMessage } from '@/api/client';
import type { Partner } from '@/domain/types';
import { humanize } from '@/domain/format';
import StatusBadge from '@/ui/StatusBadge.vue';
import QueryState from '@/ui/QueryState.vue';
import EmptyState from '@/ui/EmptyState.vue';
import Modal from '@/ui/Modal.vue';
import { notify } from '@/ui/toast';
import { usePartnerActions, usePartners, type NewPartner } from './api';

const session = useSession();
const storeName = useStoreNames();
const { data: stores } = useStores();
const availableOnly = ref(false);
const partners = usePartners(() => ({ storeId: session.storeId, available: availableOnly.value || undefined }));
const { create, update } = usePartnerActions();

const dispatchStores = computed(() => {
  const allowed = permittedStores(session.principal, PERMS.DISPATCH_MANAGE);
  return (stores.value ?? []).filter((s) => s.fulfils_orders && (allowed === null || allowed.includes(Number(s.id))));
});

async function toggleAvailable(p: Partner) {
  try {
    await update.mutateAsync({ id: Number(p.id), isAvailable: !p.is_available });
  } catch (e) {
    notify(errorMessage(e), 'error');
  }
}
async function deactivate(p: Partner) {
  if (!confirm(`Deactivate ${p.full_name}? They will no longer be offered for trips.`)) return;
  try {
    await update.mutateAsync({ id: Number(p.id), status: 'INACTIVE' });
    notify(`${p.full_name} deactivated`);
  } catch (e) {
    notify(errorMessage(e), 'error');
  }
}

// ---- create ----
const creating = ref(false);
const formError = ref('');
const blank = (): NewPartner & { password: string; vehicleNumber: string } => ({
  storeId: session.storeId ?? Number(dispatchStores.value[0]?.id ?? 0),
  fullName: '', phone: '', partnerType: 'INHOUSE', vehicleType: 'BIKE', vehicleNumber: '', maxStops: 15, capacityKg: null, password: '',
});
const form = reactive(blank());
function openCreate() {
  Object.assign(form, blank());
  formError.value = '';
  creating.value = true;
}
async function submit() {
  formError.value = '';
  try {
    const p = await create.mutateAsync({
      ...form,
      vehicleNumber: form.vehicleNumber.trim() || null,
      capacityKg: form.capacityKg ? Number(form.capacityKg) : null,
      maxStops: Number(form.maxStops) || undefined,
      password: form.password || undefined,
    });
    notify(`${p.full_name} added`);
    creating.value = false;
  } catch (e) {
    formError.value = errorMessage(e);
  }
}
</script>

<template>
  <div class="stack">
    <header class="row">
      <h1>Delivery partners</h1>
      <span class="spacer" />
      <label class="row small"><input v-model="availableOnly" type="checkbox" /> Available only</label>
      <button class="btn primary" type="button" :disabled="!dispatchStores.length" @click="openCreate">Add partner</button>
    </header>

    <section class="card flush">
      <QueryState :loading="partners.isLoading.value" :error="partners.error.value" :has-data="!!partners.data.value">
        <EmptyState v-if="!partners.data.value?.length" title="No delivery partners" hint="Add a partner to start assigning trips." />
        <table v-else class="data">
          <thead><tr><th>Name</th><th>Store</th><th>Type</th><th>Vehicle</th><th class="num">Max stops</th><th>App login</th><th>Availability</th><th /></tr></thead>
          <tbody>
            <tr v-for="p in partners.data.value" :key="p.id">
              <td>{{ p.full_name }}<div class="muted small">{{ p.phone }}</div></td>
              <td>{{ storeName(p.store_id) }}</td>
              <td>{{ humanize(p.partner_type) }}</td>
              <td>{{ humanize(p.vehicle_type) }}<div class="muted small mono">{{ p.vehicle_number }}</div></td>
              <td class="num">{{ p.max_stops }}<span v-if="p.capacity_kg" class="muted small"> · {{ p.capacity_kg }} kg</span></td>
              <td>{{ p.user_id ? 'Yes' : 'No' }}</td>
              <td>
                <button class="btn sm" type="button" :disabled="update.isPending.value" :title="p.is_available ? 'Mark busy' : 'Mark available'" @click="toggleAvailable(p)">
                  <StatusBadge :status="p.is_available ? 'ACTIVE' : 'INACTIVE'" />
                  {{ p.is_available ? 'Available' : 'Busy' }}
                </button>
              </td>
              <td class="num"><button class="btn sm danger" type="button" @click="deactivate(p)">Deactivate</button></td>
            </tr>
          </tbody>
        </table>
      </QueryState>
    </section>

    <Modal :open="creating" title="Add delivery partner" width="560px" @close="creating = false">
      <form class="stack" @submit.prevent="submit">
        <div class="form-grid">
          <label class="field">
            Store
            <select v-model.number="form.storeId" required>
              <option v-for="s in dispatchStores" :key="s.id" :value="Number(s.id)">{{ s.name }}</option>
            </select>
          </label>
          <label class="field">Full name <input v-model="form.fullName" required /></label>
          <label class="field">Phone <input v-model="form.phone" type="tel" required minlength="10" /></label>
          <label class="field">
            Type
            <select v-model="form.partnerType">
              <option value="INHOUSE">In-house</option>
              <option value="FREELANCE">Freelance</option>
              <option value="THIRD_PARTY">Third party</option>
            </select>
          </label>
          <label class="field">
            Vehicle
            <select v-model="form.vehicleType">
              <option v-for="v in ['BIKE', 'AUTO', 'VAN', 'TRUCK']" :key="v" :value="v">{{ humanize(v) }}</option>
            </select>
          </label>
          <label class="field">Vehicle number <input v-model="form.vehicleNumber" /></label>
          <label class="field">Max stops per trip <input v-model.number="form.maxStops" type="number" min="1" /></label>
          <label class="field">Capacity (kg) <input v-model.number="form.capacityKg" type="number" min="1" /></label>
        </div>
        <label class="field">
          Partner app password (optional, min 8 chars)
          <input v-model="form.password" type="password" minlength="8" autocomplete="new-password" />
        </label>
        <div v-if="formError" class="error-box" role="alert">{{ formError }}</div>
        <div class="row">
          <span class="spacer" />
          <button type="button" class="btn" @click="creating = false">Cancel</button>
          <button type="submit" class="btn primary" :disabled="create.isPending.value">Add partner</button>
        </div>
      </form>
    </Modal>
  </div>
</template>
