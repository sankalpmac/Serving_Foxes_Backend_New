import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import pg from 'pg';
import type {
  ApiErrorDetail,
  ApiErrorResponse,
} from '../api/api-response.types.js';
import { ErrorCode } from '../api/error-codes.js';
import { AppException } from '../exceptions/app.exception.js';
import {
  mapPostgresError,
  type NormalizedError,
} from './postgres-error.mapper.js';

const CODE_FOR_STATUS: Record<number, ErrorCode> = {
  400: ErrorCode.BAD_REQUEST,
  401: ErrorCode.UNAUTHORIZED,
  403: ErrorCode.FORBIDDEN,
  404: ErrorCode.NOT_FOUND,
  409: ErrorCode.CONFLICT,
  422: ErrorCode.VALIDATION_FAILED,
  429: ErrorCode.TOO_MANY_REQUESTS,
  503: ErrorCode.SERVICE_UNAVAILABLE,
};

/** Turns EVERY error (ours, Nest's, PostgreSQL's, unexpected) into the standard error response. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const error = this.normalize(exception);

    if (error.statusCode >= 500) {
      this.logger.error(
        `${request.method} ${request.originalUrl}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ApiErrorResponse = {
      success: false,
      statusCode: error.statusCode,
      message: error.message,
      error: {
        code: error.code,
        ...(error.details?.length ? { details: error.details } : {}),
      },
      timestamp: new Date().toISOString(),
      path: request.originalUrl,
    };
    response.status(error.statusCode).json(body);
  }

  private normalize(
    exception: unknown,
  ): NormalizedError & { details?: ApiErrorDetail[] } {
    if (exception instanceof AppException) {
      return {
        statusCode: exception.getStatus(),
        code: exception.code,
        message: exception.message,
        details: exception.details,
      };
    }
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const res = exception.getResponse();
      let message = exception.message;
      if (typeof res === 'object' && res !== null && 'message' in res) {
        const m = (res as { message: unknown }).message;
        message = Array.isArray(m) ? m.join(', ') : String(m);
      }
      return {
        statusCode,
        code: CODE_FOR_STATUS[statusCode] ?? ErrorCode.INTERNAL_ERROR,
        message,
      };
    }
    if (exception instanceof pg.DatabaseError) {
      return mapPostgresError(exception);
    }
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'Something went wrong. Please try again.',
    };
  }
}
