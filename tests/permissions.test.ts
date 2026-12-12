import { describe, expect, it } from 'vitest';
import { hasPermission, permittedStores } from '@/auth/permissions';
import type { Principal } from '@/domain/types';

const principal = (grants: Principal['grants']): Principal => ({ userId: 1, grants, customerId: null, partnerId: null });

describe('permissions (mirrors the backend rule)', () => {
  const admin = principal([{ role: 'SUPER_ADMIN', storeId: null, permissions: ['dispatch:manage', 'orders:read'] }]);
  const dispatcher = principal([{ role: 'DISPATCHER', storeId: 2, permissions: ['dispatch:manage', 'orders:read'] }]);

  it('global grants cover every store', () => {
    expect(hasPermission(admin, 'dispatch:manage', 3)).toBe(true);
    expect(permittedStores(admin, 'dispatch:manage')).toBeNull();
  });
  it('store-scoped grants only cover their store', () => {
    expect(hasPermission(dispatcher, 'dispatch:manage', 2)).toBe(true);
    expect(hasPermission(dispatcher, 'dispatch:manage', 3)).toBe(false);
    expect(hasPermission(dispatcher, 'reports:read')).toBe(false);
    expect(permittedStores(dispatcher, 'dispatch:manage')).toEqual([2]);
  });
  it('no principal means no access', () => {
    expect(hasPermission(null, 'orders:read')).toBe(false);
  });
});
