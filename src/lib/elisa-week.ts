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
