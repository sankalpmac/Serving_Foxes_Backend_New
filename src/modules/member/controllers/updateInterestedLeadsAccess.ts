import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { APPROVED_STATUS, STATUS_CODE } from "../../../common/constants.js";
import { AppError, handleError } from "../../../common/error.js";
import { getMemberInfo } from "../../../common/helpers.js";
import { sendResponse } from "../../../common/response.js";

// PATCH /api/v1/members/:id/interested-leads  (admin)
// Body: { "allowed": true } gives the member Interested leads access, false takes it away.
export const updateInterestedLeadsAccess = async (
  req: Request,
  res: Response,
) => {
  try {
    const adminId = req.user!.id;
    const memberId = req.params.id as string;
    const { allowed } = req.body;

    await queryAsUser(adminId, async (client) => {
      const member = await getMemberInfo(client, memberId);
      if (!member)
        throw new AppError(STATUS_CODE.NOT_FOUND, "Member not found");
      if (member.isAdmin) {
        throw new AppError(
          STATUS_CODE.BAD_REQUEST,
          "Admins always have Interested leads access",
        );
      }
      if (member.status !== APPROVED_STATUS) {
        throw new AppError(
          STATUS_CODE.BAD_REQUEST,
          "Approve this member first",
        );
      }

      if (allowed) {
        await client.query(
          `insert into public.interested_leads_access (user_id, granted_by) values ($1, $2)
           on conflict (user_id) do nothing`,
          [memberId, adminId],
        );
      } else {
        await client.query(
          "delete from public.interested_leads_access where user_id = $1",
          [memberId],
        );
      }
    });

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: allowed
        ? "Interested leads access granted"
        : "Interested leads access removed",
      data: null,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
