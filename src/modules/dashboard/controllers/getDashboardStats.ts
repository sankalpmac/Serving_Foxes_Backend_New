import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// GET /api/v1/dashboard/stats  (any signed-in, approved user)
// Everyone gets "leads assigned to me". Only an admin also gets the totals
// (all leads, candidates, access requests), same as the old app.
// The numbers come from the database's security rules, so each person only counts what they may see.
export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const user = req.user!;
    const isAdmin = user.role === "admin";

    const stats = await queryAsUser(user.id, async (client) => {
      const assigned = await client.query(
        "select count(*)::int as count from public.leads where assigned_to = $1",
        [user.id],
      );

      if (!isAdmin) {
        return {
          assigned: assigned.rows[0].count,
          leads: null,
          candidates: null,
          pending: null,
        };
      }

      const totals = await client.query(
        `select (select count(*)::int from public.leads) as leads,
                (select count(*)::int from public.candidates) as candidates,
                (select count(*)::int from public.profiles where status = 'pending') as pending`,
      );

      return {
        assigned: assigned.rows[0].count,
        leads: totals.rows[0].leads,
        candidates: totals.rows[0].candidates,
        pending: totals.rows[0].pending,
      };
    });

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Dashboard figures fetched successfully",
      data: stats,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
