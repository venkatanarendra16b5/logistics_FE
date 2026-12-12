import type { Principal } from '@/domain/types';

export const PERMS = {
  ORDERS_READ: 'orders:read',
  ORDERS_MANAGE: 'orders:manage',
  DISPATCH_MANAGE: 'dispatch:manage',
  REPORTS_READ: 'reports:read',
} as const;

/** Same rule as the backend: a global grant (storeId null) or a grant for this store. */
export function hasPermission(p: Principal | null, permission: string, storeId?: number | null): boolean {
  if (!p) return false;
  return p.grants.some((g) => g.permissions.includes(permission) && (g.storeId === null || storeId == null || g.storeId === storeId));
}

/** Store ids the principal may act on; null = all stores. */
export function permittedStores(p: Principal | null, permission: string): number[] | null {
  if (!p) return [];
  const grants = p.grants.filter((g) => g.permissions.includes(permission));
  if (grants.some((g) => g.storeId === null)) return null;
  return grants.map((g) => g.storeId as number);
}
