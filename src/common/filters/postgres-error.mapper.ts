import { HttpStatus } from '@nestjs/common';
import type pg from 'pg';
import { ErrorCode } from '../api/error-codes.js';

export interface NormalizedError {
  statusCode: number;
  code: ErrorCode;
  message: string;
}

/** Translates PostgreSQL error codes into API errors. Messages from RAISE EXCEPTION are written for users, so they pass through. */
export function mapPostgresError(error: pg.DatabaseError): NormalizedError {
  switch (error.code) {
    case 'P0001': // RAISE EXCEPTION in your database functions
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
        message: error.message,
      };
    case '42501': // security rule or permission refused
      return {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.FORBIDDEN,
        message: 'You do not have permission to do this',
      };
    case '23505': // unique violation
      return {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
        message: 'This record already exists',
      };
    case '23503': // foreign key violation
      return {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
        message: 'This record is linked to other data',
      };
    case '23502': // not null
    case '23514': // check constraint
    case '22P02': // invalid input syntax
    case '22001': // value too long
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
        message: 'Some data is missing or invalid',
      };
    case '40001': // serialization failure
    case '40P01': // deadlock
      return {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
        message: 'Please try again',
      };
    default:
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        code: ErrorCode.INTERNAL_ERROR,
        message: 'Something went wrong. Please try again.',
      };
  }
}
