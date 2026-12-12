<script setup lang="ts">
import { computed } from 'vue';

/**
 * Lightweight route/cluster preview drawn as SVG from lat/lng (no map tiles, works offline).
 * `depot` is the store; `points` are stops in visiting order when `route` is set.
 */
export interface MapPoint {
  id: number | string;
  lat: number;
  lng: number;
  label?: string;
  title?: string;
  tone?: 'pending' | 'done' | 'failed';
}

const props = defineProps<{
  points: MapPoint[];
  depot?: { lat: number; lng: number } | null;
  route?: boolean;
  /** Draw a circle of this radius (km) around `center`, e.g. a batch's cluster radius. */
  circle?: { lat: number; lng: number; radiusKm: number } | null;
  height?: number;
  /** Fit the view to the stops only; an out-of-frame store is pinned to the nearest edge. */
  focus?: boolean;
}>();

const W = 640;
const H = computed(() => props.height ?? 320);
const PAD = 28;

const view = computed(() => {
  const all = [...props.points.map((p) => ({ lat: p.lat, lng: p.lng }))];
  if (props.depot && (!props.focus || !props.points.length)) all.push(props.depot);
  if (props.circle) {
    const dLat = props.circle.radiusKm / 111;
    const dLng = props.circle.radiusKm / (111 * Math.cos((props.circle.lat * Math.PI) / 180));
    all.push({ lat: props.circle.lat + dLat, lng: props.circle.lng + dLng }, { lat: props.circle.lat - dLat, lng: props.circle.lng - dLng });
  }
  if (!all.length) return null;
  const lats = all.map((p) => p.lat);
  const lngs = all.map((p) => p.lng);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const kx = Math.cos((midLat * Math.PI) / 180); // equirectangular: shrink longitude by latitude
  const minX = Math.min(...lngs) * kx, maxX = Math.max(...lngs) * kx;
  const minY = Math.min(...lats), maxY = Math.max(...lats);
  const span = Math.max(maxX - minX, maxY - minY, 0.005);
  const scale = Math.min((W - 2 * PAD) / Math.max(maxX - minX, span * 0.3), (H.value - 2 * PAD) / Math.max(maxY - minY, span * 0.3));
  const ox = (W - (maxX - minX) * scale) / 2, oy = (H.value - (maxY - minY) * scale) / 2;
  const project = (lat: number, lng: number) => ({ x: ox + (lng * kx - minX) * scale, y: oy + (maxY - lat) * scale });
  return { project, pxPerKm: scale / 111 };
});

const projected = computed(() => {
  const v = view.value;
  if (!v) return [];
  return props.points.map((p) => ({ ...p, ...v.project(p.lat, p.lng) }));
});
const depotXY = computed(() => {
  if (!view.value || !props.depot) return null;
  const p = view.value.project(props.depot.lat, props.depot.lng);
  const m = 12;
  const x = Math.min(W - m, Math.max(m, p.x)), y = Math.min(H.value - m, Math.max(m, p.y));
  return { x, y, pinned: x !== p.x || y !== p.y };
});
const circleXY = computed(() =>
  view.value && props.circle ? { ...view.value.project(props.circle.lat, props.circle.lng), r: props.circle.radiusKm * view.value.pxPerKm } : null,
);
const path = computed(() => {
  if (!props.route) return '';
  const pts = [...(depotXY.value ? [depotXY.value] : []), ...projected.value];
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
});
</script>

<template>
  <svg class="map" :viewBox="`0 0 ${W} ${H}`" role="img" aria-label="Route preview">
    <circle v-if="circleXY" :cx="circleXY.x" :cy="circleXY.y" :r="circleXY.r" class="zone" />
    <path v-if="path" :d="path" class="route" />
    <g v-if="depotXY">
      <rect :x="depotXY.x - 9" :y="depotXY.y - 9" width="18" height="18" rx="3" class="depot" />
      <text :x="depotXY.x" :y="depotXY.y + 4" class="depot-label">S</text>
      <title>{{ depotXY.pinned ? 'Store (off-screen, in this direction)' : 'Store' }}</title>
    </g>
    <g v-for="p in projected" :key="p.id">
      <circle :cx="p.x" :cy="p.y" r="11" class="stop" :class="p.tone ?? 'pending'" />
      <text :x="p.x" :y="p.y + 4" class="stop-label">{{ p.label ?? '' }}</text>
      <title>{{ p.title }}</title>
    </g>
    <text v-if="!projected.length && !depotXY" :x="W / 2" :y="H / 2" class="empty">No locations</text>
  </svg>
</template>

<style scoped>
.map { width: 100%; height: auto; display: block; background: var(--surface-2); border-radius: 6px; }
.zone { fill: color-mix(in srgb, var(--accent) 12%, transparent); stroke: var(--accent); stroke-dasharray: 4 4; }
.route { fill: none; stroke: var(--primary); stroke-width: 2.5; stroke-linejoin: round; opacity: 0.8; }
.depot { fill: var(--text); }
.depot-label { fill: var(--surface); font-size: 11px; font-weight: 700; text-anchor: middle; }
.stop { stroke: var(--surface); stroke-width: 2; }
.stop.pending { fill: var(--info); }
.stop.done { fill: var(--success); }
.stop.failed { fill: var(--danger); }
.stop-label { fill: #fff; font-size: 11px; font-weight: 700; text-anchor: middle; pointer-events: none; }
.empty { fill: var(--muted); text-anchor: middle; }
</style>
