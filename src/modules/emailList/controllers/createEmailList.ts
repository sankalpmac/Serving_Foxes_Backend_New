import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// POST /api/v1/email-lists  (managers)
// Body: { name, description? }
export const createEmailList = async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;

    const result = await queryAsUser(req.user!.id, (client) =>
      client.query(
        `insert into public.email_lists (name, description, created_by)
         values ($1, nullif($2, ''), $3)
         returning id`,
        [name, description ?? "", req.user!.id],
      ),
    );

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.CREATED,
      message: "List created",
      data: { id: result.rows[0].id },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
