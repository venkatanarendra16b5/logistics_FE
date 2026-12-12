import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import App from './App.vue';
import { router } from './app/router';
import { ApiError, setUnauthorizedHandler } from './api/client';
import { useSession } from './auth/session';
import './ui/styles.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: true,
      // Do not retry client errors (4xx); they will not fix themselves.
      retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
    },
  },
});

const app = createApp(App);
const pinia = createPinia();
app.use(pinia).use(router).use(VueQueryPlugin, { queryClient });

setUnauthorizedHandler(() => {
  useSession(pinia).logout();
  queryClient.clear();
  if (router.currentRoute.value.path !== '/login') router.push({ path: '/login', query: { next: router.currentRoute.value.fullPath } });
});

app.mount('#app');
