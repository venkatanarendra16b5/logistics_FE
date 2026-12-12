import type { AddressSnapshot } from './types';

/** Stores operate in India; show times in the business time zone, not the viewer's. Override with VITE_TIME_ZONE. */
export const TIME_ZONE = import.meta.env.VITE_TIME_ZONE ?? 'Asia/Kolkata';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

/** Money is integer paise on the wire. */
export const formatMoney = (paise: number | null | undefined): string => inr.format(Number(paise ?? 0) / 100);

export const formatDateTime = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: TIME_ZONE }) : '—';

export const formatTime = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE }) : '—';

/** 'YYYY-MM-DD' of an instant in the business time zone (en-CA formats as ISO date). */
export const localDate = (d = new Date()): string => d.toLocaleDateString('en-CA', { timeZone: TIME_ZONE });

/** Shift a 'YYYY-MM-DD' date by whole days (calendar arithmetic, no time zone involved). */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

export const formatKm = (km: number | null | undefined): string => (km == null ? '—' : `${Number(km).toFixed(1)} km`);

export const humanize = (code: string | null | undefined): string =>
  code ? code.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '—';

export function addressLine(a: AddressSnapshot | null | undefined): string {
  if (!a) return '—';
  return [a.line1, a.line2, a.locality, a.city, a.pincode].filter(Boolean).join(', ');
}
