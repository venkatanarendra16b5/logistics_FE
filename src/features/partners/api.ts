import { useMutation, useQuery } from '@tanstack/vue-query';
import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { api } from '@/api/client';
import type { Partner, VehicleType } from '@/domain/types';
import { useInvalidateLogistics } from '@/features/orders/api';

export function usePartners(filter: MaybeRefOrGetter<{ storeId?: number | null; available?: boolean }>) {
  return useQuery({
    queryKey: computed(() => ['partners', toValue(filter)]),
    queryFn: () => api.get<Partner[]>('/logistics/partners', { ...toValue(filter) }),
  });
}

export interface NewPartner {
  storeId: number;
  fullName: string;
  phone: string;
  partnerType: Partner['partner_type'];
  vehicleType: VehicleType;
  vehicleNumber?: string | null;
  maxStops?: number;
  capacityKg?: number | null;
  password?: string;
}

export function usePartnerActions() {
  const refresh = useInvalidateLogistics();
  return {
    create: useMutation({ mutationFn: (v: NewPartner) => api.post<Partner>('/logistics/partners', v), onSuccess: refresh }),
    update: useMutation({
      mutationFn: (v: { id: number; status?: 'ACTIVE' | 'INACTIVE'; isAvailable?: boolean; maxStops?: number }) => {
        const { id, ...patch } = v;
        return api.patch<Partner>(`/logistics/partners/${id}`, patch);
      },
      onSuccess: refresh,
    }),
  };
}
