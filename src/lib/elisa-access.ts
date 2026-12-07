export const ELISA_AGENDA_USERS = ['Amanda', 'Elisa', 'Duda', 'Cris', 'Vanderlei'] as const;

export function canAccessElisaAgenda(displayName: string | null | undefined): boolean {
  return !!displayName && (ELISA_AGENDA_USERS as readonly string[]).includes(displayName);
}

export function shouldStartOnElisaAgenda(displayName: string | null | undefined): boolean {
  return displayName === 'Elisa';
}
