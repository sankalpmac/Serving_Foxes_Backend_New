import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// POST /api/v1/leads/by-ids  (managers)
// Body: { leadIds }. Returns those leads, used by "Export selection".
// (POST because a few thousand ids are too long for a URL.)
export const getLeadsByIds = async (req: Request, res: Response) => {
  try {
    const { leadIds } = req.body;

    const result = await queryAsUser(req.user!.id, (client) =>
      client.query(
        `select id, full_name as "fullName", email, phone, company, job_title as "jobTitle",
                website, source, status
         from public.leads
         where id = any($1::uuid[])
         order by created_at desc`,
        [leadIds],
      ),
    );

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Leads fetched successfully",
      data: result.rows,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
