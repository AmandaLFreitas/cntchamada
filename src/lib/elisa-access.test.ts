import { describe, expect, it } from 'vitest';
import { canAccessElisaAgenda } from './elisa-access';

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
