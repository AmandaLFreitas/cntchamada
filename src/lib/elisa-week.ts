// Week helpers for the "Experimentais Elisa" tab (weeks run Monday → Sunday).
export const WEEK_DAYS = ['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'] as const;
const pad = (n: number) => String(n).padStart(2, '0');
export const toYmd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromYmd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const toBr = (s: string) => { const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };
export function weekStart(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7));
  return r;
}
export function addDays(d: Date, n: number): Date { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
export function weekDates(start: Date): string[] { return WEEK_DAYS.map((_, i) => toYmd(addDays(start, i))); }
export function weekdayIndex(ymd: string): number { return (fromYmd(ymd).getDay() + 6) % 7; }
export function dateForWeekday(start: Date, index: number): string { return toYmd(addDays(start, index)); }
export const CLASS_DAYS = WEEK_DAYS.slice(0, 6);
export const isValidTime = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
export const uniqueTimes = (times: string[]) => Array.from(new Set(times.filter(isValidTime))).sort();
/** Each distinct selected time is one lesson; extras are added on top. */
export const lessonTotal = (times: string[], extra: number) => uniqueTimes(times).length + Math.max(0, extra || 0);
/** Choosing the quantity directly: keep the earliest times, extras make up the rest (never below 1 lesson). */
export function applyQuantity(qty: number, times: string[]) {
  const t = uniqueTimes(times);
  const q = Math.max(1, Math.floor(Number(qty)) || 1);
  return q >= t.length ? { times: t, extra_lessons: q - t.length } : { times: t.slice(0, q), extra_lessons: 0 };
}
export const maskTime = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d; };
