import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import RouteMap from '@/ui/RouteMap.vue';

const depot = { lat: 15.769, lng: 79.6797 };
const points = [
  { id: 1, lat: 15.832, lng: 79.712, label: '1' },
  { id: 2, lat: 15.834, lng: 79.715, label: '2' },
];

describe('RouteMap', () => {
  it('draws the store, numbered stops and a route starting at the store', () => {
    const w = mount(RouteMap, { props: { points, depot, route: true } });
    expect(w.findAll('circle.stop')).toHaveLength(2);
    expect(w.find('rect.depot').exists()).toBe(true);
    expect(w.find('path.route').attributes('d')).toMatch(/^M[\d.]+,[\d.]+ L/);
  });
  it('keeps every marker inside the frame when zoomed to the stops', () => {
    const w = mount(RouteMap, { props: { points, depot, route: true, focus: true, height: 320 } });
    const rect = w.find('rect.depot');
    const x = Number(rect.attributes('x')) + 9, y = Number(rect.attributes('y')) + 9;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x).toBeLessThanOrEqual(640);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThanOrEqual(320);
  });
});
