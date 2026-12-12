import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { api } from '@/api/client';
import type { Order, OrderDetail } from '@/domain/types';

export interface OrderFilter {
  status?: string;
  deliveryDate?: string;
  limit: number;
  offset: number;
}

export function useOrders(filter: MaybeRefOrGetter<OrderFilter>) {
  return useQuery({
    queryKey: computed(() => ['orders', toValue(filter)]),
    queryFn: () => api.get<Order[]>('/orders', { ...toValue(filter) }),
    placeholderData: (prev) => prev,
  });
}

export function useOrder(id: MaybeRefOrGetter<number>) {
  return useQuery({ queryKey: computed(() => ['order', toValue(id)]), queryFn: () => api.get<OrderDetail>(`/orders/${toValue(id)}`) });
}

/** Any order/batch/trip change can move the others, so refresh all logistics data. */
export function useInvalidateLogistics() {
  const qc = useQueryClient();
  return () =>
    Promise.all(['orders', 'order', 'batches', 'batch', 'trips', 'trip', 'partners', 'dashboard'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
}

export function useOrderActions() {
  const refresh = useInvalidateLogistics();
  return {
    pack: useMutation({ mutationFn: (id: number) => api.post<Order>(`/orders/${id}/pack`), onSuccess: refresh }),
    cancel: useMutation({ mutationFn: (v: { id: number; reason: string }) => api.post<Order>(`/orders/${v.id}/cancel`, { reason: v.reason }), onSuccess: refresh }),
    returnToStore: useMutation({
      mutationFn: (v: { id: number; reason: string }) => api.post<Order>(`/logistics/orders/${v.id}/return`, { reason: v.reason }),
      onSuccess: refresh,
    }),
  };
}
