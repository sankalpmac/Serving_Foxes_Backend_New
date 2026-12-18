import { NextFunction, Request, Response } from "express";
import {
  APPROVED_STATUS,
  MESSAGES,
  Role,
  STATUS_CODE,
} from "../common/constants.js";
import {
  findUserById,
  isBanned,
  LoggedInUser,
  readToken,
} from "../common/helpers.js";
import { handleError, sendError } from "../common/error.js";

// Lets TypeScript know about req.user.
declare global {
  namespace Express {
    interface Request {
      user?: LoggedInUser;
    }
  }
}

// Checks the login token and puts the user on req.user.
// Use on every route that needs a login:  router.get("/", auth, getAllUsers)
export const auth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await checkLogin(req, res, next, false);
  } catch (error) {
    handleError(res, error);
  }
};

// Same as auth, but also lets in users who are still waiting for approval (only for /auth/me).
export const authAllowPending = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await checkLogin(req, res, next, true);
  } catch (error) {
    handleError(res, error);
  }
};

const checkLogin = async (
  req: Request,
  res: Response,
  next: NextFunction,
  allowPending: boolean,
) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    return sendError(res, {
      statusCode: STATUS_CODE.UNAUTHORIZED,
      message: MESSAGES.LOGIN_REQUIRED,
    });
  }

  const userId = readToken(token);
  if (!userId) {
    return sendError(res, {
      statusCode: STATUS_CODE.UNAUTHORIZED,
      message: MESSAGES.SESSION_EXPIRED,
    });
  }

  const user = await findUserById(userId);
  if (!user || user.deletedAt || isBanned(user.bannedUntil)) {
    return sendError(res, {
      statusCode: STATUS_CODE.UNAUTHORIZED,
      message: MESSAGES.ACCOUNT_INACTIVE,
    });
  }
  if (user.status !== APPROVED_STATUS && !allowPending) {
    return sendError(res, {
      statusCode: STATUS_CODE.FORBIDDEN,
      message: MESSAGES.ACCOUNT_PENDING,
    });
  }

  req.user = user;
  next();
};

// Only lets these roles through. Use after auth:
//   router.delete("/:id", auth, allowRoles("admin"), deleteUser)
export const allowRoles = (...roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendError(res, {
        statusCode: STATUS_CODE.UNAUTHORIZED,
        message: MESSAGES.LOGIN_REQUIRED,
      });
    }
    if (!roles.includes(req.user.role)) {
      return sendError(res, {
        statusCode: STATUS_CODE.FORBIDDEN,
        message: MESSAGES.NO_PERMISSION,
      });
    }
    next();
  };
};
