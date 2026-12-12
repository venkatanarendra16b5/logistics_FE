import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { api, tokenStore } from '@/api/client';
import type { Principal } from '@/domain/types';
import { hasPermission } from './permissions';

export const useSession = defineStore('session', () => {
  const principal = ref<Principal | null>(null);
  const loaded = ref(false);
  /** Store the console is focused on; null = all permitted stores. Persisted per browser. */
  const storeId = ref<number | null>(Number(localStorage.getItem('logistics.storeId')) || null);

  const isAuthenticated = computed(() => principal.value !== null);

  async function restore() {
    if (loaded.value) return;
    loaded.value = true;
    if (!tokenStore.get()) return;
    try {
      principal.value = await api.get<Principal>('/auth/me');
    } catch {
      tokenStore.clear();
    }
  }

  async function login(phone: string, password: string) {
    const res = await api.post<{ token: string; principal: Principal }>('/auth/login', { phone, password });
    tokenStore.set(res.token);
    principal.value = res.principal;
    loaded.value = true;
  }

  function logout() {
    tokenStore.clear();
    principal.value = null;
  }

  function setStore(id: number | null) {
    storeId.value = id;
    if (id) localStorage.setItem('logistics.storeId', String(id));
    else localStorage.removeItem('logistics.storeId');
  }

  const can = (permission: string, store?: number | null) => hasPermission(principal.value, permission, store);

  return { principal, loaded, storeId, isAuthenticated, restore, login, logout, setStore, can };
});
