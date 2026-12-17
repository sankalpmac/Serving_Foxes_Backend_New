import { SetMetadata } from '@nestjs/common';
import type { AppRole } from '../../database/db.types.js';

export const ROLES_KEY = 'roles';

/** Only these roles may use the route: @Roles('admin', 'senior_consultant') */
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);
