/** Shapes returned by logistics_BE. Rows are snake_case DB rows; ids and money are numbers, dates 'YYYY-MM-DD'. */

export interface RoleGrant {
  role: string;
  storeId: number | null; // null = all stores
  permissions: string[];
}
export interface Principal {
  userId: number;
  grants: RoleGrant[];
  customerId: number | null;
  partnerId: number | null;
}

export interface Store {
  id: number;
  code: string;
  name: string;
  city_name: string;
  store_type: string;
  latitude: number;
  longitude: number;
  is_active: boolean;
  fulfils_orders: boolean;
}

export type OrderStatus =
  | 'PENDING_PAYMENT' | 'CONFIRMED' | 'AWAITING_AGGREGATION' | 'BATCHED' | 'PACKED' | 'OUT_FOR_DELIVERY'
  | 'DELIVERED' | 'DELIVERY_FAILED' | 'RETURNED' | 'CANCELLED' | 'EXPIRED';

export interface AddressSnapshot {
  label?: string;
  contactName?: string;
  contactPhone?: string;
  line1?: string;
  line2?: string | null;
  locality?: string | null;
  city?: string;
  pincode?: string;
}

export interface Order {
  id: number;
  order_number: string;
  customer_id: number;
  store_id: number;
  address_snapshot: AddressSnapshot;
  delivery_latitude: number;
  delivery_longitude: number;
  zone_type: string;
  distance_km: number;
  status: OrderStatus;
  payment_status: string;
  payment_method: string;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  delivery_charge: number;
  grand_total: number;
  delivery_date: string;
  delivery_slot_code: string;
  slot_start: string;
  slot_end: string;
  delivery_batch_id: number | null;
  notes: string | null;
  placed_at: string;
  delivered_at: string | null;
  cancel_reason: string | null;
}

export interface OrderItem {
  id: number;
  product_id: number;
  product_name?: string;
  sku?: string;
  quantity: number;
  unit_price?: number;
  line_total?: number;
  [k: string]: unknown;
}
export interface StatusHistory {
  id: number;
  from_status: string | null;
  to_status: string;
  actor_user_id: number | null;
  reason: string | null;
  created_at: string;
}
export interface OrderDetail extends Order {
  items: OrderItem[];
  history: StatusHistory[];
}

export type BatchStatus = 'OPEN' | 'FROZEN' | 'ASSIGNED' | 'OUT_FOR_DELIVERY' | 'COMPLETED' | 'CANCELLED';
export interface Batch {
  id: number;
  batch_number: string;
  store_id: number;
  zone_type: string;
  delivery_date: string;
  slot_code: string;
  anchor_latitude: number;
  anchor_longitude: number;
  cluster_radius_km: number;
  status: BatchStatus;
  order_count: number;
  total_value: number;
  freeze_at: string;
  frozen_at: string | null;
}
export interface BatchDetail extends Batch {
  orders: Pick<Order, 'id' | 'order_number' | 'status' | 'grand_total' | 'delivery_latitude' | 'delivery_longitude' | 'address_snapshot'>[];
}

export type TripStatus = 'PLANNED' | 'DISPATCHED' | 'COMPLETED' | 'CANCELLED';
export interface Trip {
  id: number;
  trip_number: string;
  store_id: number;
  partner_id: number | null;
  delivery_date: string;
  slot_code: string;
  status: TripStatus;
  planned_distance_km: number | null;
  route_provider: string | null;
  dispatched_at: string | null;
  completed_at: string | null;
}
export interface TripStop {
  id: number;
  trip_id: number;
  order_id: number;
  delivery_batch_id: number | null;
  sequence: number;
  latitude: number;
  longitude: number;
  status: 'PENDING' | 'DELIVERED' | 'FAILED';
  failure_reason: string | null;
  otp_verified: boolean;
  completed_at: string | null;
  order_number: string;
  order_status: OrderStatus;
  address_snapshot: AddressSnapshot;
  grand_total: number;
  payment_method: string;
  payment_status: string;
}
export interface TripDetail extends Trip {
  stops: TripStop[];
}

export type VehicleType = 'BIKE' | 'AUTO' | 'VAN' | 'TRUCK';
export interface Partner {
  id: number;
  user_id: number | null;
  store_id: number;
  full_name: string;
  phone: string;
  partner_type: 'INHOUSE' | 'FREELANCE' | 'THIRD_PARTY';
  vehicle_type: VehicleType;
  vehicle_number: string | null;
  max_stops: number;
  capacity_kg: number | null;
  status: 'ACTIVE' | 'INACTIVE';
  is_available: boolean;
}

export interface Dashboard {
  date: string;
  ordersByStatus: { status: string; count: number }[];
  placedToday: { revenue: number; orders: number };
  openAlerts: { alert_type: string; count: number }[];
  batchesByStatus: { status: string; count: number }[];
}
export interface DeliveryPerformanceRow {
  store_id: number;
  zone_type: string;
  delivered: number;
  on_time: number;
  failed: number;
}
