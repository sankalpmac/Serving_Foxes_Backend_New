import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { map, type Observable } from 'rxjs';
import type { ApiSuccessResponse } from '../api/api-response.types.js';
import { Paginated } from '../api/paginated.js';
import { RAW_RESPONSE_KEY } from '../decorators/raw-response.decorator.js';
import { RESPONSE_MESSAGE_KEY } from '../decorators/response-message.decorator.js';

/** Wraps every successful result in the standard success response. */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(RAW_RESPONSE_KEY, targets))
      return next.handle();

    const message =
      this.reflector.getAllAndOverride<string>(RESPONSE_MESSAGE_KEY, targets) ??
      'Success';
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    return next.handle().pipe(
      map((result): ApiSuccessResponse<unknown> => {
        const isPage = result instanceof Paginated;
        return {
          success: true,
          statusCode: response.statusCode,
          message,
          data: isPage ? result.items : (result ?? null),
          ...(isPage ? { meta: { pagination: result.meta } } : {}),
          timestamp: new Date().toISOString(),
          path: request.originalUrl,
        };
      }),
    );
  }
}
