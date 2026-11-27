import { describe, expect, it } from 'vitest';
import { compareTimeSlots, sortTimeSlots, timeSlotDayIndex, timeSlotMinutes } from './time-slot-order';

const slot = (day_of_week: string, start_time: string, end_time: string) => ({
  id: `${day_of_week}-${start_time}`,
  day_of_week,
  start_time,
  end_time,
});

describe('sortTimeSlots', () => {
  it('coloca o 11:00–12:00 ao lado do 10:00–11:00, não no fim da grade', () => {
    // Ordem exata em que o banco devolve hoje: o 11:00 foi inserido por último.
    const insertedOrder = [
      slot('Quarta', '08:00', '09:00'),
      slot('Quarta', '09:00', '10:00'),
      slot('Quarta', '10:00', '11:00'),
      slot('Quarta', '13:30', '14:30'),
      slot('Quarta', '14:30', '15:30'),
      slot('Quarta', '15:30', '16:30'),
      slot('Quarta', '16:30', '17:30'),
      slot('Quarta', '11:00', '12:00'),
    ];

    const ordered = sortTimeSlots(insertedOrder).map(s => `${s.start_time}–${s.end_time}`);

    expect(ordered).toEqual([
      '08:00–09:00',
      '09:00–10:00',
      '10:00–11:00',
      '11:00–12:00',
      '13:30–14:30',
      '14:30–15:30',
      '15:30–16:30',
      '16:30–17:30',
    ]);
  });

  it('ordena os dias da semana de segunda a sábado', () => {
    const ordered = sortTimeSlots([
      slot('Sábado', '08:00', '09:00'),
      slot('Terça', '08:00', '09:00'),
      slot('Quinta', '08:00', '09:00'),
      slot('Segunda', '08:00', '09:00'),
      slot('Quarta', '08:00', '09:00'),
    ]).map(s => s.day_of_week);

    expect(ordered).toEqual(['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sábado']);
  });

  it('reconhece nomes com e sem acento e variações de dia', () => {
    expect(timeSlotDayIndex('Sábado')).toBe(timeSlotDayIndex('Sabado'));
    expect(timeSlotDayIndex('Terça')).toBe(timeSlotDayIndex('terca'));
    expect(timeSlotDayIndex('Segunda-feira')).toBe(1);
    expect(timeSlotDayIndex('Domingo')).toBe(99);
  });

  it('converte horário em minutos e manda valor inválido para o fim', () => {
    expect(timeSlotMinutes('11:00')).toBe(660);
    expect(timeSlotMinutes('13:30')).toBe(810);
    expect(timeSlotMinutes(null)).toBe(Number.MAX_SAFE_INTEGER);
    expect(timeSlotMinutes('abc')).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('não muta o array recebido', () => {
    const original = [slot('Quinta', '11:00', '12:00'), slot('Segunda', '08:00', '09:00')];
    const snapshot = [...original];
    sortTimeSlots(original);
    expect(original).toEqual(snapshot);
  });

  it('devolve array vazio quando não há horários', () => {
    expect(sortTimeSlots([])).toEqual([]);
    expect(sortTimeSlots(null)).toEqual([]);
    expect(sortTimeSlots(undefined)).toEqual([]);
  });

  it('empata pelo fim do horário quando o início é igual', () => {
    const ordered = sortTimeSlots([
      slot('Segunda', '09:00', '11:00'),
      slot('Segunda', '09:00', '10:00'),
    ]).map(s => `${s.start_time}–${s.end_time}`);

    expect(ordered).toEqual(['09:00–10:00', '09:00–11:00']);
  });

  it('comparador é estável para o mesmo dia e horário', () => {
    const a = slot('Quarta', '10:00', '11:00');
    const b = slot('Quarta', '10:00', '11:00');
    expect(compareTimeSlots(a, b)).toBe(0);
  });
});
