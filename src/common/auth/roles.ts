import type { AppRole } from '../../database/db.types.js';

/**
 * Highest role wins, same order as the current app (src/lib/roles.ts there).
 * super_admin is not in this list on purpose: the current app treats it as a Team member
 * unless the account is also admin. Change it here once that decision is made.
 */
export const ROLE_PRIORITY: readonly AppRole[] = [
  'admin',
  'senior_consultant',
  'hr_consultant',
  'member',
];

export function primaryRole(roles: readonly AppRole[]): AppRole {
  return ROLE_PRIORITY.find((role) => roles.includes(role)) ?? 'member';
}
