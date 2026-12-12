import { describe, expect, it } from 'vitest';
import { addDays, addressLine, formatMoney, formatTime, humanize, localDate, plural } from '@/domain/format';

describe('format', () => {
  it('formats integer paise as rupees', () => {
    expect(formatMoney(524000)).toBe('₹5,240.00');
    expect(formatMoney(null)).toBe('₹0.00');
  });
  it('uses the business time zone (IST) for times and dates', () => {
    expect(formatTime('2026-12-13T01:30:00.000Z')).toMatch(/07:00\s*am/i);
    // 20:00 UTC on the 12th is already the 13th in India.
    expect(localDate(new Date('2026-12-12T20:00:00Z'))).toBe('2026-12-13');
  });
  it('does calendar arithmetic on YYYY-MM-DD', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -6)).toBe('2026-02-23');
  });
  it('humanizes codes and pluralizes', () => {
    expect(humanize('OUT_FOR_DELIVERY')).toBe('Out for delivery');
    expect(plural(1, 'order')).toBe('1 order');
    expect(plural(3, 'batch', 'batches')).toBe('3 batches');
  });
  it('joins address parts, skipping blanks', () => {
    expect(addressLine({ line1: '11 Main road', line2: null, locality: 'Kurichedu', city: 'Darsi', pincode: '523247' })).toBe('11 Main road, Kurichedu, Darsi, 523247');
  });
});
