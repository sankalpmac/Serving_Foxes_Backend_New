import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ALLOW_PENDING_KEY } from '../../../common/auth/allow-pending.decorator.js';
import type { AuthenticatedRequest } from '../../../common/auth/authenticated-user.js';
import { IS_PUBLIC_KEY } from '../../../common/auth/public.decorator.js';
import { AppException } from '../../../common/exceptions/app.exception.js';
import { AuthService, type JwtPayload } from '../auth.service.js';

/** Runs on EVERY route (registered globally). Routes marked @Public() skip it. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets))
      return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw AppException.unauthorized();

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw AppException.unauthorized(
        'Your session has expired. Please sign in again.',
      );
    }

    const user = await this.auth.resolveRequestUser(payload.sub);
    if (!user)
      throw AppException.unauthorized(
        'Your account is no longer active. Please sign in again.',
      );

    const allowPending = this.reflector.getAllAndOverride<boolean>(
      ALLOW_PENDING_KEY,
      targets,
    );
    if (user.status !== 'approved' && !allowPending) {
      throw AppException.forbidden('Your account is waiting for approval');
    }

    request.user = user;
    return true;
  }
}
