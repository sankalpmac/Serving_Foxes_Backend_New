import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// GET /api/v1/email-lists  (managers)
// Every email list, newest first, with how many leads are in it.
export const getAllEmailLists = async (req: Request, res: Response) => {
  try {
    const result = await queryAsUser(req.user!.id, (client) =>
      client.query(
        `select l.id, l.name, l.description, coalesce(c.total, 0)::int as "leadCount"
         from public.email_lists l
         left join public.email_list_counts() c on c.list_id = l.id
         order by l.created_at desc`,
      ),
    );

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Email lists fetched successfully",
      data: result.rows,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
