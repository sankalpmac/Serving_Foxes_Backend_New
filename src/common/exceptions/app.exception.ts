import { HttpException, HttpStatus } from '@nestjs/common';
import type { ApiErrorDetail } from '../api/api-response.types.js';
import { ErrorCode } from '../api/error-codes.js';

/** The one way modules throw errors: throw AppException.notFound('Lead') */
export class AppException extends HttpException {
  constructor(
    readonly code: ErrorCode,
    message: string,
    status: HttpStatus,
    readonly details?: ApiErrorDetail[],
  ) {
    super(message, status);
  }

  static badRequest(message: string, details?: ApiErrorDetail[]): AppException {
    return new AppException(
      ErrorCode.BAD_REQUEST,
      message,
      HttpStatus.BAD_REQUEST,
      details,
    );
  }

  static validation(details: ApiErrorDetail[]): AppException {
    return new AppException(
      ErrorCode.VALIDATION_FAILED,
      'Some fields are invalid',
      HttpStatus.BAD_REQUEST,
      details,
    );
  }

  static unauthorized(message = 'Please sign in to continue'): AppException {
    return new AppException(
      ErrorCode.UNAUTHORIZED,
      message,
      HttpStatus.UNAUTHORIZED,
    );
  }

  static forbidden(
    message = 'You do not have permission to do this',
  ): AppException {
    return new AppException(ErrorCode.FORBIDDEN, message, HttpStatus.FORBIDDEN);
  }

  static notFound(what = 'Resource'): AppException {
    return new AppException(
      ErrorCode.NOT_FOUND,
      `${what} not found`,
      HttpStatus.NOT_FOUND,
    );
  }

  static conflict(message: string): AppException {
    return new AppException(ErrorCode.CONFLICT, message, HttpStatus.CONFLICT);
  }
}
