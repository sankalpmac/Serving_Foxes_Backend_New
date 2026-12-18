import { Request, Response } from "express";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { toPublicUser } from "../../../common/helpers.js";
import { sendResponse } from "../../../common/response.js";

// GET /api/v1/auth/me  (works for pending users too, so the app can show "waiting for approval")
export const getMe = (req: Request, res: Response) => {
  try {
    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Current user",
      data: toPublicUser(req.user!),
    });
  } catch (error) {
    return handleError(res, error);
  }
};
