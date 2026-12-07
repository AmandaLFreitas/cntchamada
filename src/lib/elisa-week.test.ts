import { describe, it, expect } from 'vitest';
import { weekStart, toYmd, weekDates, weekdayIndex } from './elisa-week';
describe('elisa week', () => {
  it('starts on Monday', () => { expect(toYmd(weekStart(new Date(2026, 11, 13)))).toBe('2026-12-07'); });
  it('lists Monday to Sunday', () => { const w = weekDates(new Date(2026, 11, 7)); expect(w[0]).toBe('2026-12-07'); expect(w[6]).toBe('2026-12-13'); });
  it('maps Sunday to last index', () => { expect(weekdayIndex('2026-12-13')).toBe(6); });
});
import { lessonTotal } from './elisa-week';
describe('elisa lesson total', () => {
  it('two times = 2', () => { expect(lessonTotal(['08:00', '10:00'], 0)).toBe(2); });
  it('four times = 4', () => { expect(lessonTotal(['08:00', '09:00', '10:00', '11:00'], 0)).toBe(4); });
  it('adds extras', () => { expect(lessonTotal(['08:00', '10:00'], 2)).toBe(4); });
  it('no double count', () => { expect(lessonTotal(['08:00', '08:00'], 0)).toBe(1); });
});
