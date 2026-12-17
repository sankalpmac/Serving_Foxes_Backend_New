import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedRequest } from '../../../common/auth/authenticated-user.js';
import { ROLES_KEY } from '../../../common/auth/roles.decorator.js';
import { AppException } from '../../../common/exceptions/app.exception.js';
import type { AppRole } from '../../../database/db.types.js';

/** Runs after JwtAuthGuard. Only checks routes that have @Roles(...). */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<AppRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user) throw AppException.unauthorized();
    if (!required.includes(user.role)) throw AppException.forbidden();
    return true;
  }
}
