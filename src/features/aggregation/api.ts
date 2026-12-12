import { useMutation, useQuery } from '@tanstack/vue-query';
import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { api } from '@/api/client';
import type { Batch, BatchDetail } from '@/domain/types';
import { useInvalidateLogistics } from '@/features/orders/api';

export interface BatchFilter {
  storeId?: number | null;
  deliveryDate?: string;
  status?: string;
}

export function useBatches(filter: MaybeRefOrGetter<BatchFilter>) {
  return useQuery({
    queryKey: computed(() => ['batches', toValue(filter)]),
    queryFn: () => api.get<Batch[]>('/logistics/batches', { ...toValue(filter) }),
    refetchInterval: 30_000,
  });
}

export function useBatch(id: MaybeRefOrGetter<number | null>) {
  return useQuery({
    queryKey: computed(() => ['batch', toValue(id)]),
    queryFn: () => api.get<BatchDetail>(`/logistics/batches/${toValue(id)}`),
    enabled: computed(() => toValue(id) != null),
  });
}

export function useFreezeBatch() {
  const refresh = useInvalidateLogistics();
  return useMutation({ mutationFn: (id: number) => api.post<BatchDetail>(`/logistics/batches/${id}/freeze`), onSuccess: refresh });
}
