import { Response } from "express";
import { MESSAGES, STATUS_CODE } from "./constants.js";

interface ApiError {
  statusCode: number;
  message: string;
  data?: any;
}

// Every error response goes through this one function.
//   return sendError(res, { statusCode: 404, message: "User not found" });
export const sendError = (res: Response, error: ApiError): Response => {
  return res.status(error.statusCode).json({
    success: false,
    statusCode: error.statusCode,
    message: error.message,
    data: error.data ?? null,
  });
};

// Throw this inside a controller to stop it with a clear message:
//   throw new AppError(404, "User not found");
export class AppError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

// Use in every controller's catch block:
//   } catch (error) {
//     return handleError(res, error);
//   }
// It picks the right status code and message, then calls sendError.
export const handleError = (res: Response, error: any): Response => {
  // Errors we threw on purpose (AppError)
  if (error instanceof AppError) {
    return sendError(res, {
      statusCode: error.statusCode,
      message: error.message,
    });
  }

  // Errors from PostgreSQL
  const databaseError = getDatabaseError(error?.code, error?.message);
  if (databaseError) {
    return sendError(res, databaseError);
  }

  // Anything else: log it for us, show a safe message to the user
  console.error(error);
  return sendError(res, {
    statusCode: STATUS_CODE.SERVER_ERROR,
    message: MESSAGES.SERVER_ERROR,
  });
};

// Turns PostgreSQL error codes into a status code and a readable message.
const getDatabaseError = (code?: string, message?: string): ApiError | null => {
  switch (code) {
    case "P0001": // RAISE EXCEPTION inside a database function (message is written for users)
      return {
        statusCode: STATUS_CODE.BAD_REQUEST,
        message: message ?? MESSAGES.SERVER_ERROR,
      };
    case "42501": // blocked by a security rule
      return {
        statusCode: STATUS_CODE.FORBIDDEN,
        message: MESSAGES.NO_PERMISSION,
      };
    case "23505": // duplicate
      return {
        statusCode: STATUS_CODE.CONFLICT,
        message: "This record already exists",
      };
    case "23503": // linked to other data
      return {
        statusCode: STATUS_CODE.CONFLICT,
        message: "This record is linked to other data",
      };
    case "23502": // missing value
    case "23514": // check failed
    case "22P02": // wrong format
    case "22001": // too long
      return {
        statusCode: STATUS_CODE.BAD_REQUEST,
        message: "Some data is missing or invalid",
      };
    default:
      return null;
  }
};
