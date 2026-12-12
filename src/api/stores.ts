import { useQuery } from '@tanstack/vue-query';
import { computed } from 'vue';
import { api } from './client';
import type { Store } from '@/domain/types';

export function useStores() {
  return useQuery({ queryKey: ['stores'], queryFn: () => api.get<Store[]>('/stores'), staleTime: 10 * 60_000 });
}

/** id -> store name lookup for tables. */
export function useStoreNames() {
  const { data } = useStores();
  return computed(() => {
    const m = new Map<number, string>();
    for (const s of data.value ?? []) m.set(Number(s.id), s.name);
    return (id: number | null | undefined) => (id == null ? '—' : (m.get(Number(id)) ?? `Store #${id}`));
  });
}
