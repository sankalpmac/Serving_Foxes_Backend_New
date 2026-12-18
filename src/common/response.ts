import { Response } from "express";

interface ApiResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: any;
}

// Every API sends its answer through this one function, so all responses look the same.
export const sendResponse = (
  res: Response,
  response: ApiResponse,
): Response => {
  return res.status(response.statusCode).json({
    success: response.success,
    statusCode: response.statusCode,
    message: response.message,
    data: response.data,
  });
};
