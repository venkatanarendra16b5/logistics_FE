import { createRouter, createWebHistory } from 'vue-router';
import { useSession } from '@/auth/session';
import { PERMS } from '@/auth/permissions';
import AppLayout from './AppLayout.vue';

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean;
    perm?: string;
  }
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: () => import('@/features/auth/LoginPage.vue'), meta: { public: true } },
    {
      path: '/',
      component: AppLayout,
      children: [
        { path: '', component: () => import('@/features/dashboard/DashboardPage.vue'), meta: { perm: PERMS.REPORTS_READ } },
        { path: 'orders', component: () => import('@/features/orders/OrdersPage.vue'), meta: { perm: PERMS.ORDERS_READ } },
        { path: 'orders/:id', component: () => import('@/features/orders/OrderDetailPage.vue'), meta: { perm: PERMS.ORDERS_READ }, props: (r) => ({ id: Number(r.params.id) }) },
        { path: 'batches', component: () => import('@/features/aggregation/BatchBoardPage.vue'), meta: { perm: PERMS.DISPATCH_MANAGE } },
        { path: 'trips', component: () => import('@/features/dispatch/TripsPage.vue'), meta: { perm: PERMS.DISPATCH_MANAGE } },
        { path: 'trips/:id', component: () => import('@/features/dispatch/TripDetailPage.vue'), meta: { perm: PERMS.DISPATCH_MANAGE }, props: (r) => ({ id: Number(r.params.id) }) },
        { path: 'partners', component: () => import('@/features/partners/PartnersPage.vue'), meta: { perm: PERMS.DISPATCH_MANAGE } },
        { path: 'forbidden', component: () => import('@/features/auth/ForbiddenPage.vue') },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.beforeEach(async (to) => {
  const session = useSession();
  await session.restore();
  if (to.meta.public) return session.isAuthenticated && to.path === '/login' ? '/' : true;
  if (!session.isAuthenticated) return { path: '/login', query: { next: to.fullPath } };
  if (to.meta.perm && !session.can(to.meta.perm)) {
    // Land on the first page the user may open (e.g. a dispatcher has no reports access).
    if (to.path === '/') {
      if (session.can(PERMS.DISPATCH_MANAGE)) return '/batches';
      if (session.can(PERMS.ORDERS_READ)) return '/orders';
    }
    return to.path === '/forbidden' ? true : '/forbidden';
  }
  return true;
});
