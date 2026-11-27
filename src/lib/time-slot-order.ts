/**
 * Horário de aula: ordenação cronológica.
 *
 * Os registros de `time_slots` chegam do banco na ordem física de inserção,
 * então um horário criado depois (ex.: 11:00–12:00) aparecia no fim da grade,
 * longe do 10:00–11:00. Este módulo ordena por dia da semana e, dentro do dia,
 * pelo horário de início.
 */

export type TimeSlotLike = {
  day_of_week?: string | null;
  start_time?: string | null;
  end_time?: string | null;
};

const normalize = (value?: string | null) =>
  (value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

/** Segunda → Sábado. Dias fora dessa lista vêm por último, sem perder a ordem por hora. */
const DAY_ORDER: Record<string, number> = {
  segunda: 1, 'segunda-feira': 1,
  terca: 2, 'terca-feira': 2,
  quarta: 3, 'quarta-feira': 3,
  quinta: 4, 'quinta-feira': 4,
  sexta: 5, 'sexta-feira': 5,
  sabado: 6, 'sabado-feira': 6,
};

export const timeSlotDayIndex = (day?: string | null): number => DAY_ORDER[normalize(day)] ?? 99;

/** "08:00" → minutos desde a meia-noite; valores inválidos vão para o fim. */
export const timeSlotMinutes = (time?: string | null): number => {
  const [rawHour, rawMinute] = (time || '').split(':');
  const hour = Number(rawHour);
  const minute = Number(rawMinute);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return Number.MAX_SAFE_INTEGER;
  return hour * 60 + minute;
};

/**
 * Comparador cronológico: dia da semana, depois início, depois fim.
 * Não muta o array recebido.
 */
export function compareTimeSlots(a: TimeSlotLike, b: TimeSlotLike): number {
  const byDay = timeSlotDayIndex(a.day_of_week) - timeSlotDayIndex(b.day_of_week);
  if (byDay !== 0) return byDay;
  const byStart = timeSlotMinutes(a.start_time) - timeSlotMinutes(b.start_time);
  if (byStart !== 0) return byStart;
  return timeSlotMinutes(a.end_time) - timeSlotMinutes(b.end_time);
}

/** Devolve uma cópia ordenada por dia e horário de início. */
export function sortTimeSlots<T extends TimeSlotLike>(slots: readonly T[] | null | undefined): T[] {
  if (!slots?.length) return [];
  return [...slots].sort(compareTimeSlots);
}
