import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { AppError, handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// GET /api/v1/leads/:id  (signed in; you only get leads you are allowed to see)
export const getLeadById = async (req: Request, res: Response) => {
  try {
    const result = await queryAsUser(req.user!.id, (client) =>
      client.query(
        `select id, full_name as "fullName", email, phone, company, job_title as "jobTitle", website,
                source, status, notes, assigned_to as "assignedTo", call_status as "callStatus",
                last_call_outcome as "lastCallOutcome", last_called_at as "lastCalledAt",
                created_at as "createdAt", follow_up_at as "followUpAt", extra_emails as "extraEmails",
                unread_reply_at as "unreadReplyAt", contact_stopped_at as "contactStoppedAt"
         from public.leads
         where id = $1`,
        [req.params.id],
      ),
    );

    const lead = result.rows[0];
    if (!lead) throw new AppError(STATUS_CODE.NOT_FOUND, "Lead not found");

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Lead fetched successfully",
      data: lead,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
