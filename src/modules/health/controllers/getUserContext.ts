import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// GET /api/v1/health/as-user/:userId  (development only)
// Proves the database sees the user: a member should see only their own leads.
export const getUserContext = async (req: Request, res: Response) => {
  try {
    const userId = req.params.userId as string;

    const data = await queryAsUser(userId, async (client) => {
      const who = await client.query(
        "select auth.uid() as uid, current_user as role",
      );
      const leads = await client.query(
        "select count(*)::int as count from leads",
      );
      return {
        uid: who.rows[0].uid,
        role: who.rows[0].role,
        leadsVisible: leads.rows[0].count,
      };
    });

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "User context checked",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
