import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

const ROLE_LABEL: Record<string, string> = {
  member: "Team member",
  senior_consultant: "Team Leader",
  hr_consultant: "HR / Quality consultant",
};

// PATCH /api/v1/members/:id/role  (admin)
// Body: { "role": "senior_consultant" }
// The database function set_member_role checks the rules
// (only admins, not your own role, never to or from Admin) and gives the error message.
export const updateMemberRole = async (req: Request, res: Response) => {
  try {
    const memberId = req.params.id as string;
    const { role } = req.body;

    await queryAsUser(req.user!.id, (client) =>
      client.query("select public.set_member_role($1, $2)", [memberId, role]),
    );

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: `Role changed to ${ROLE_LABEL[role]}`,
      data: null,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
