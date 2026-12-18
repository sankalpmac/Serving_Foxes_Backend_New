import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// POST /api/v1/leads/assign  (managers)
// Gives the leads to a caller (or takes the caller off when memberId is null).
// The database function assign_leads does the work, same as the old app:
// a lead that has a follow-up waiting stays with its member ("locked") unless the Admin sends override: true.
export const assignLeads = async (req: Request, res: Response) => {
  try {
    const { leadIds, memberId, override } = req.body;

    const result = await queryAsUser(req.user!.id, (client) =>
      client.query(
        "select public.assign_leads($1::uuid[], $2::uuid, $3) as result",
        [leadIds, memberId, override],
      ),
    );

    const moved: number = result.rows[0].result.moved ?? 0;
    const locked: string[] = result.rows[0].result.locked ?? [];

    let message = memberId
      ? `${moved} leads assigned`
      : `${moved} leads unassigned`;
    if (locked.length > 0)
      message += ` · ${locked.length} kept with their member (follow-up waiting)`;

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message,
      data: { moved, locked },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
