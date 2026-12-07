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
import { applyQuantity } from './elisa-week';
describe('elisa quantity picker', () => {
  it('typing 5 with 2 times keeps both times and adds 3 extras', () => {
    expect(applyQuantity(5, ['08:00', '10:00'])).toEqual({ times: ['08:00', '10:00'], extra_lessons: 3 });
  });
  it('clicking 1 with 2 times trims to the earliest time and no extras', () => {
    expect(applyQuantity(1, ['08:00', '10:00'])).toEqual({ times: ['08:00'], extra_lessons: 0 });
  });
  it('never goes below one lesson', () => {
    expect(applyQuantity(0, ['08:00'])).toEqual({ times: ['08:00'], extra_lessons: 0 });
  });
  it('repeated times are not counted twice', () => {
    expect(applyQuantity(3, ['08:00', '08:00'])).toEqual({ times: ['08:00'], extra_lessons: 2 });
  });
  it('the picked quantity is exactly the total', () => {
    const v = applyQuantity(7, ['08:00', '09:00']);
    expect(lessonTotal(v.times, v.extra_lessons)).toBe(7);
  });
});
