import { NextFunction, Request, Response } from "express";
import { MESSAGES, STATUS_CODE } from "../common/constants.js";
import { sendError } from "../common/error.js";

// Any URL that doesn't exist.
export const notFound = (req: Request, res: Response) => {
  return sendError(res, {
    statusCode: STATUS_CODE.NOT_FOUND,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
};

// Last safety net: errors that happen before a controller runs (for example a broken JSON body).
// Express knows this is the error handler because it has 4 arguments.
export const errorHandler = (
  error: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (error?.type === "entity.parse.failed") {
    return sendError(res, {
      statusCode: STATUS_CODE.BAD_REQUEST,
      message: "The request body is not valid JSON",
    });
  }

  console.error(error);
  return sendError(res, {
    statusCode: STATUS_CODE.SERVER_ERROR,
    message: MESSAGES.SERVER_ERROR,
  });
};
