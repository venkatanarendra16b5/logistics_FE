/** Badge tone per status code; anything unknown renders neutral. */
export type Tone = 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'accent';

const TONES: Record<string, Tone> = {
  // orders
  PENDING_PAYMENT: 'warning', CONFIRMED: 'info', AWAITING_AGGREGATION: 'accent', BATCHED: 'info', PACKED: 'accent',
  OUT_FOR_DELIVERY: 'warning', DELIVERED: 'success', DELIVERY_FAILED: 'danger', RETURNED: 'neutral', CANCELLED: 'neutral', EXPIRED: 'neutral',
  // batches
  OPEN: 'accent', FROZEN: 'info', ASSIGNED: 'warning', COMPLETED: 'success',
  // trips & stops
  PLANNED: 'info', DISPATCHED: 'warning', PENDING: 'neutral', FAILED: 'danger',
  // partners & payments
  ACTIVE: 'success', INACTIVE: 'neutral', PAID: 'success', REFUND_PENDING: 'warning', REFUNDED: 'neutral', COD_PENDING: 'warning', COD_COLLECTED: 'success', VOID: 'neutral',
};
export const toneOf = (status: string): Tone => TONES[status] ?? 'neutral';

export const ORDER_STATUSES = [
  'PENDING_PAYMENT', 'CONFIRMED', 'AWAITING_AGGREGATION', 'BATCHED', 'PACKED', 'OUT_FOR_DELIVERY',
  'DELIVERED', 'DELIVERY_FAILED', 'RETURNED', 'CANCELLED', 'EXPIRED',
] as const;
export const BATCH_STATUSES = ['OPEN', 'FROZEN', 'ASSIGNED', 'OUT_FOR_DELIVERY', 'COMPLETED', 'CANCELLED'] as const;
export const TRIP_STATUSES = ['PLANNED', 'DISPATCHED', 'COMPLETED', 'CANCELLED'] as const;

/** Which staff actions the order state machine allows (mirrors order-state-machine.ts; the server still decides). */
export const canPack = (s: string) => s === 'BATCHED';
export const canCancel = (s: string) => ['PENDING_PAYMENT', 'CONFIRMED', 'AWAITING_AGGREGATION', 'BATCHED', 'PACKED'].includes(s);
export const canReturn = (s: string) => s === 'DELIVERY_FAILED';
