import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { AppError, handleError } from "../../../common/error.js";
import { getMemberInfo } from "../../../common/helpers.js";
import { sendResponse } from "../../../common/response.js";

// PATCH /api/v1/members/:id/status  (admin)
// Body: { "status": "approved" } or { "status": "rejected" }
// Approves a sign-up, declines it, or revokes an approved member's access.
export const updateMemberStatus = async (req: Request, res: Response) => {
  try {
    const adminId = req.user!.id;
    const memberId = req.params.id as string;
    const { status } = req.body;

    if (memberId === adminId) {
      throw new AppError(
        STATUS_CODE.BAD_REQUEST,
        "You cannot change your own access",
      );
    }

    await queryAsUser(adminId, async (client) => {
      const member = await getMemberInfo(client, memberId);
      if (!member)
        throw new AppError(STATUS_CODE.NOT_FOUND, "Member not found");
      if (member.isAdmin)
        throw new AppError(STATUS_CODE.BAD_REQUEST, "Admins can't be changed");

      await client.query(
        `update public.profiles
         set status = $1,
             approved_at = case when $1 = 'approved' then now() else null end,
             approved_by = case when $1 = 'approved' then $2::uuid else null end
         where id = $3`,
        [status, adminId, memberId],
      );
    });

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: status === "approved" ? "Member approved" : "Access declined",
      data: null,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
