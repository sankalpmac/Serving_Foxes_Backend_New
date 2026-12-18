import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// GET /api/v1/leads/filter-options  (signed in)
// Everything the Prospects page needs to fill its filter dropdowns, in one call.
export const getLeadFilterOptions = async (req: Request, res: Response) => {
  try {
    const data = await queryAsUser(req.user!.id, async (client) => {
      // statuses, sources, outcomes, total and unassigned counts (database function from the old app)
      const options = await client.query(
        "select public.lead_filter_options() as options",
      );

      const emailLists = await client.query(
        "select id, name from public.email_lists order by created_at desc",
      );

      // CSV files that still have leads (same rule as the old app)
      const csvFiles = await client.query(
        `select s.id, s.label from public.csv_sources s
         where s.deleting_at is null
           and exists (select 1 from public.csv_source_leads c where c.source_id = s.id)
         order by s.created_at desc`,
      );

      const callers = await client.query(
        `select id, coalesce(full_name, email) as name from public.profiles
         where status = 'approved' order by coalesce(full_name, email)`,
      );

      return {
        ...options.rows[0].options,
        emailLists: emailLists.rows,
        csvFiles: csvFiles.rows,
        callers: callers.rows,
      };
    });

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Filter options fetched successfully",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
