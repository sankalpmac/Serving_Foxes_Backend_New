import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { AppError, handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// GET /api/v1/email-lists/:id/leads?limit=200  (managers)
// The leads in one list, newest added first. "View" asks for 200, "Export" for all of them.
export const getEmailListLeads = async (req: Request, res: Response) => {
  try {
    const listId = req.params.id;
    const limit = (req.query as Record<string, any>).limit ?? null; // null = no limit

    const data = await queryAsUser(req.user!.id, async (client) => {
      const list = await client.query(
        "select id, name from public.email_lists where id = $1",
        [listId],
      );
      if (list.rowCount === 0)
        throw new AppError(STATUS_CODE.NOT_FOUND, "List not found");

      const leads = await client.query(
        `select l.id, l.full_name as "fullName", l.email, l.phone, l.company, l.job_title as "jobTitle",
                l.website, l.source, l.status
         from public.email_list_members m
         join public.leads l on l.id = m.lead_id
         where m.list_id = $1
         order by m.created_at desc
         limit $2`,
        [listId, limit],
      );

      return { list: list.rows[0], leads: leads.rows };
    });

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "List leads fetched successfully",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
