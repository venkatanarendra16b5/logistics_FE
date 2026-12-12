<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useSession } from '@/auth/session';
import { PERMS, permittedStores } from '@/auth/permissions';
import { useStores } from '@/api/stores';

const session = useSession();
const router = useRouter();
const { data: stores } = useStores();

const nav = computed(() =>
  [
    { to: '/', label: 'Dashboard', perm: PERMS.REPORTS_READ },
    { to: '/orders', label: 'Orders', perm: PERMS.ORDERS_READ },
    { to: '/batches', label: 'Aggregation', perm: PERMS.DISPATCH_MANAGE },
    { to: '/trips', label: 'Trips', perm: PERMS.DISPATCH_MANAGE },
    { to: '/partners', label: 'Partners', perm: PERMS.DISPATCH_MANAGE },
  ].filter((n) => session.can(n.perm)),
);

/** Stores the user can dispatch for (or read orders for). */
const myStores = computed(() => {
  const allowed = permittedStores(session.principal, PERMS.DISPATCH_MANAGE) ?? permittedStores(session.principal, PERMS.ORDERS_READ);
  return (stores.value ?? []).filter((s) => s.fulfils_orders && (allowed === null || allowed.includes(Number(s.id))));
});
const canPickAll = computed(() => permittedStores(session.principal, PERMS.DISPATCH_MANAGE) === null);

const storeModel = computed({
  get: () => session.storeId ?? '',
  set: (v: number | string) => session.setStore(v === '' ? null : Number(v)),
});

function logout() {
  session.logout();
  router.push('/login');
}
</script>

<template>
  <div class="shell">
    <aside class="side">
      <div class="brand">
        <span class="logo">◆</span>
        <div>
          <strong>Logistics</strong>
          <div class="muted small">Distribution console</div>
        </div>
      </div>
      <nav>
        <RouterLink v-for="n in nav" :key="n.to" :to="n.to" class="nav-link" :class="{ exact: n.to === '/' }">{{ n.label }}</RouterLink>
      </nav>
      <div class="spacer" />
      <div class="foot">
        <label class="field">
          Store
          <select v-model="storeModel">
            <option v-if="canPickAll" value="">All stores</option>
            <option v-for="s in myStores" :key="s.id" :value="Number(s.id)">{{ s.name }}</option>
          </select>
        </label>
        <button class="btn sm" type="button" @click="logout">Sign out</button>
      </div>
    </aside>
    <main class="main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.shell { display: grid; grid-template-columns: 220px 1fr; min-height: 100vh; }
.side { background: var(--surface); border-right: 1px solid var(--border); padding: 16px 12px; display: flex; flex-direction: column; gap: 20px; position: sticky; top: 0; height: 100vh; }
.brand { display: flex; gap: 10px; align-items: center; padding: 0 6px; }
.logo { color: var(--primary); font-size: 22px; }
nav { display: flex; flex-direction: column; gap: 2px; }
.nav-link { padding: 8px 10px; border-radius: 6px; color: var(--text); font-weight: 550; }
.nav-link:hover { background: var(--surface-2); text-decoration: none; }
.nav-link.router-link-active:not(.exact), .nav-link.exact.router-link-exact-active { background: var(--primary-soft); color: var(--primary); }
.spacer { flex: 1; }
.foot { display: flex; flex-direction: column; gap: 10px; padding: 0 6px; }
.main { padding: 24px 28px 48px; min-width: 0; }
@media (max-width: 760px) {
  .shell { grid-template-columns: 1fr; }
  .side { position: static; height: auto; flex-direction: row; flex-wrap: wrap; align-items: center; }
  nav { flex-direction: row; flex-wrap: wrap; }
  .spacer { display: none; }
  .foot { flex-direction: row; align-items: flex-end; }
  .main { padding: 16px; }
}
</style>
