import bcrypt from "bcryptjs";
import { Request, Response } from "express";
import { queryAsService } from "../../../config/database.js";
import { BCRYPT_COST, STATUS_CODE } from "../../../common/constants.js";
import { AppError, handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// POST /api/v1/auth/change-password
export const changePassword = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const { currentPassword, newPassword } = req.body;

    // 1. Check the current password
    const result = await queryAsService((client) =>
      client.query(
        `select encrypted_password as "passwordHash" from auth.users where id = $1`,
        [userId],
      ),
    );
    const passwordHash = result.rows[0]?.passwordHash;
    if (
      !passwordHash ||
      !(await bcrypt.compare(currentPassword, passwordHash))
    ) {
      throw new AppError(
        STATUS_CODE.BAD_REQUEST,
        "Your current password is incorrect",
      );
    }
    if (currentPassword === newPassword) {
      throw new AppError(
        STATUS_CODE.BAD_REQUEST,
        "New password must be different from the current one",
      );
    }

    // 2. Save the new password
    const newHash = await bcrypt.hash(newPassword, BCRYPT_COST);
    await queryAsService((client) =>
      client.query(
        "update auth.users set encrypted_password = $1, updated_at = now() where id = $2",
        [newHash, userId],
      ),
    );

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Password changed",
      data: null,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
