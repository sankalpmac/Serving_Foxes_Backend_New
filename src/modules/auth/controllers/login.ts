import bcrypt from "bcryptjs";
import { Request, Response } from "express";
import { queryAsService } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { AppError, handleError } from "../../../common/error.js";
import {
  createToken,
  findUserById,
  isBanned,
  toPublicUser,
} from "../../../common/helpers.js";
import { sendResponse } from "../../../common/response.js";

// Used when the email doesn't exist, so a wrong email takes as long as a wrong password.
const FAKE_HASH = bcrypt.hashSync("not-a-real-password", 10);

// POST /api/v1/auth/login
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // 1. Find the login record (passwords live in auth.users)
    const result = await queryAsService((client) =>
      client.query(
        `select id, encrypted_password as "passwordHash",
                banned_until as "bannedUntil", deleted_at as "deletedAt"
         from auth.users
         where lower(email) = $1 and is_sso_user = false
         limit 1`,
        [email],
      ),
    );
    const account = result.rows[0];

    // 2. Check the password
    const passwordOk = await bcrypt.compare(
      password,
      account?.passwordHash ?? FAKE_HASH,
    );
    if (!account || !account.passwordHash || !passwordOk || account.deletedAt) {
      throw new AppError(STATUS_CODE.UNAUTHORIZED, "Invalid email or password");
    }
    if (isBanned(account.bannedUntil)) {
      throw new AppError(
        STATUS_CODE.FORBIDDEN,
        "This account is blocked. Please contact an admin.",
      );
    }

    // 3. Load the profile and roles
    const user = await findUserById(account.id);
    if (!user) {
      throw new AppError(
        STATUS_CODE.FORBIDDEN,
        "Your account is not set up yet. Please contact an admin.",
      );
    }

    // 4. Remember the sign-in time
    await queryAsService((client) =>
      client.query(
        "update auth.users set last_sign_in_at = now(), updated_at = now() where id = $1",
        [user.id],
      ),
    );

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Signed in",
      data: {
        accessToken: createToken(user.id, user.email),
        tokenType: "Bearer",
        expiresIn: process.env.JWT_EXPIRES_IN || "8h",
        user: toPublicUser(user),
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
