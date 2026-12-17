import type { Request } from 'express';
import type { AppRole } from '../../database/db.types.js';

/** The signed-in user, attached to every request by the login guard. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string | null;
  status: string;
  role: AppRole;
  roles: AppRole[];
}

export type AuthenticatedRequest = Request & { user?: AuthenticatedUser };
