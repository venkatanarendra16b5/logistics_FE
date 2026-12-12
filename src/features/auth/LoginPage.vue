<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSession } from '@/auth/session';
import { errorMessage } from '@/api/client';

const session = useSession();
const router = useRouter();
const route = useRoute();
const phone = ref('');
const password = ref('');
const error = ref('');
const busy = ref(false);

async function submit() {
  error.value = '';
  busy.value = true;
  try {
    await session.login(phone.value.trim(), password.value);
    const next = typeof route.query.next === 'string' && route.query.next.startsWith('/') ? route.query.next : '/';
    await router.replace(next);
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="wrap">
    <form class="card login" @submit.prevent="submit">
      <div>
        <h1>Logistics console</h1>
        <p class="muted">Sign in with your staff phone number.</p>
      </div>
      <label class="field">
        Phone
        <input v-model="phone" type="tel" autocomplete="username" required inputmode="numeric" />
      </label>
      <label class="field">
        Password
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>
      <div v-if="error" class="error-box" role="alert">{{ error }}</div>
      <button class="btn primary" type="submit" :disabled="busy">{{ busy ? 'Signing in…' : 'Sign in' }}</button>
    </form>
  </div>
</template>

<style scoped>
.wrap { min-height: 100vh; display: grid; place-items: center; padding: 16px; }
.login { width: 360px; display: flex; flex-direction: column; gap: 14px; padding: 28px; }
.login p { margin: 4px 0 0; }
.login .btn { justify-content: center; padding: 9px; }
</style>
