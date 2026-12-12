import { useMutation, useQuery } from '@tanstack/vue-query';
import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { api } from '@/api/client';
import type { Trip, TripDetail } from '@/domain/types';
import { useInvalidateLogistics } from '@/features/orders/api';

export interface TripFilter {
  storeId?: number | null;
  deliveryDate?: string;
  status?: string;
}

export function useTrips(filter: MaybeRefOrGetter<TripFilter>) {
  return useQuery({
    queryKey: computed(() => ['trips', toValue(filter)]),
    queryFn: () => api.get<Trip[]>('/logistics/trips', { ...toValue(filter) }),
    refetchInterval: 30_000,
  });
}

export function useTrip(id: MaybeRefOrGetter<number>) {
  return useQuery({
    queryKey: computed(() => ['trip', toValue(id)]),
    queryFn: () => api.get<TripDetail>(`/logistics/trips/${toValue(id)}`),
    refetchInterval: 20_000,
  });
}

export type StopOutcome = { delivered: true; otp: string } | { delivered: false; reason: string };

export function useTripActions() {
  const refresh = useInvalidateLogistics();
  return {
    plan: useMutation({
      mutationFn: (v: { storeId: number; batchIds: number[]; partnerId: number | null }) => api.post<TripDetail>('/logistics/trips', v),
      onSuccess: refresh,
    }),
    assign: useMutation({
      mutationFn: (v: { tripId: number; partnerId: number }) => api.post<Trip>(`/logistics/trips/${v.tripId}/assign`, { partnerId: v.partnerId }),
      onSuccess: refresh,
    }),
    dispatch: useMutation({ mutationFn: (tripId: number) => api.post<Trip>(`/logistics/trips/${tripId}/dispatch`), onSuccess: refresh }),
    completeStop: useMutation({
      mutationFn: (v: { tripId: number; orderId: number; outcome: StopOutcome }) =>
        api.post<TripDetail>(`/logistics/trips/${v.tripId}/stops/${v.orderId}/complete`, v.outcome),
      onSuccess: refresh,
    }),
  };
}
