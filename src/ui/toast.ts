import { reactive } from 'vue';

export interface Toast {
  id: number;
  kind: 'success' | 'error';
  text: string;
}
export const toasts = reactive<Toast[]>([]);
let seq = 0;

export function notify(text: string, kind: Toast['kind'] = 'success') {
  const id = ++seq;
  toasts.push({ id, kind, text });
  if (toasts.length > 3) toasts.splice(0, toasts.length - 3); // keep the newest few
  setTimeout(() => {
    const i = toasts.findIndex((t) => t.id === id);
    if (i >= 0) toasts.splice(i, 1);
  }, kind === 'error' ? 7000 : 3500);
}
