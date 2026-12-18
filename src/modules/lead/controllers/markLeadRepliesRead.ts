import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// POST /api/v1/leads/:id/mark-replies-read  (signed in)
// Clears the "Reply" highlight. The database function only does it for people who may email this lead.
export const markLeadRepliesRead = async (req: Request, res: Response) => {
  try {
    await queryAsUser(req.user!.id, (client) =>
      client.query("select public.mark_lead_replies_seen($1)", [req.params.id]),
    );

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Reply marked as read",
      data: null,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
