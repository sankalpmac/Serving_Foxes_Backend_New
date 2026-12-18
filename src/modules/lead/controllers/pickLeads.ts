import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { toLeadSearchFilters } from "../../../common/helpers.js";
import { sendResponse } from "../../../common/response.js";

// GET /api/v1/leads/pick?count=10&owner=__unassigned__&...filters  (managers)
// "Pick N": returns the ids of the first N leads that match the filters on screen
// and belong to the chosen owner (nobody, or one caller), so the page can tick them.
export const pickLeads = async (req: Request, res: Response) => {
  try {
    const query = req.query as Record<string, any>;
    const filters = { ...toLeadSearchFilters(query), assignee: query.owner };

    const result = await queryAsUser(req.user!.id, (client) =>
      client.query("select id from public.search_leads($1::jsonb, $2, 0)", [
        JSON.stringify(filters),
        query.count,
      ]),
    );

    const leadIds: string[] = result.rows.map((row) => row.id);
    const unassigned = query.owner === "__unassigned__";

    let message: string;
    if (leadIds.length === 0) {
      message = unassigned
        ? "No unassigned leads match these filters"
        : "That caller has no leads matching these filters";
    } else {
      message = `Selected ${leadIds.length} ${unassigned ? "unassigned" : "of that caller's"} leads`;
    }

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message,
      data: { leadIds },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
