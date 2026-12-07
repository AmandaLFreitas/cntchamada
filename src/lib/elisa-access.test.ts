import { describe, expect, it } from 'vitest';
import { canAccessElisaAgenda, shouldStartOnElisaAgenda } from './elisa-access';

describe('Agenda Elisa access', () => {
  it.each(['Amanda', 'Elisa', 'Duda', 'Cris', 'Vanderlei'])('allows %s', name => {
    expect(canAccessElisaAgenda(name)).toBe(true);
  });

  it.each(['Eduardo', 'Rafa', 'Rafael', 'Henrique'])('denies %s', name => {
    expect(canAccessElisaAgenda(name)).toBe(false);
  });

  it('denies a missing or unknown user', () => {
    expect(canAccessElisaAgenda(null)).toBe(false);
    expect(canAccessElisaAgenda('Outro usuário')).toBe(false);
  });
});

describe('Agenda Elisa initial page', () => {
  it('opens the agenda first only for Elisa', () => {
    expect(shouldStartOnElisaAgenda('Elisa')).toBe(true);
    expect(shouldStartOnElisaAgenda('Amanda')).toBe(false);
    expect(shouldStartOnElisaAgenda('Duda')).toBe(false);
    expect(shouldStartOnElisaAgenda(null)).toBe(false);
  });
});
