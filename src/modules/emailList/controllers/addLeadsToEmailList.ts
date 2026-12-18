import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { AppError, handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// POST /api/v1/email-lists/:id/leads  (managers)
// Body: { leadIds }. Leads already in the list are skipped (same as the old app),
// and the message says how many were really added.
export const addLeadsToEmailList = async (req: Request, res: Response) => {
  try {
    const listId = req.params.id;
    const { leadIds } = req.body;

    const added = await queryAsUser(req.user!.id, async (client) => {
      const list = await client.query(
        "select id from public.email_lists where id = $1",
        [listId],
      );
      if (list.rowCount === 0)
        throw new AppError(STATUS_CODE.NOT_FOUND, "List not found");

      const result = await client.query(
        `insert into public.email_list_members (list_id, lead_id)
         select $1, l.id from public.leads l where l.id = any($2::uuid[])
         on conflict (list_id, lead_id) do nothing`,
        [listId, leadIds],
      );
      return result.rowCount ?? 0;
    });

    const alreadyIn = leadIds.length - added;
    let message = `${added} leads added to the list`;
    if (alreadyIn > 0) message += ` · ${alreadyIn} already in it`;

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message,
      data: { added },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
