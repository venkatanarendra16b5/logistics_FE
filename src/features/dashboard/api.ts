import { useQuery } from '@tanstack/vue-query';
import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { api } from '@/api/client';
import type { Dashboard, DeliveryPerformanceRow } from '@/domain/types';

export function useDashboard(date: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => ['dashboard', toValue(date)]),
    queryFn: () => api.get<Dashboard>('/reports/dashboard', { date: toValue(date) }),
    refetchInterval: 60_000,
  });
}

export function useDeliveryPerformance(range: MaybeRefOrGetter<{ from: string; to: string; storeId?: number | null }>) {
  return useQuery({
    queryKey: computed(() => ['dashboard', 'delivery-performance', toValue(range)]),
    queryFn: () => api.get<DeliveryPerformanceRow[]>('/reports/delivery-performance', { ...toValue(range) }),
  });
}
