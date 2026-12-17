import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { AppException } from '../exceptions/app.exception.js';
import type {
  AuthenticatedRequest,
  AuthenticatedUser,
} from './authenticated-user.js';

/** Gives a controller the signed-in user: me(@CurrentUser() user: AuthenticatedUser) */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.user) throw AppException.unauthorized();
    return request.user;
  },
);
