import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { AppError, handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// PATCH /api/v1/leads/:id  (managers; the database also lets a caller edit their own leads)
// Body: same as adding a lead. Empty boxes are saved as "no value".
// The database checks who may change contact details and gives the message if not allowed.
export const updateLead = async (req: Request, res: Response) => {
  try {
    const lead = req.body;

    const result = await queryAsUser(req.user!.id, (client) =>
      client.query(
        `update public.leads
         set full_name = $1, email = nullif($2, ''), phone = nullif($3, ''), company = nullif($4, ''),
             job_title = nullif($5, ''), website = nullif($6, ''), source = nullif($7, ''), notes = nullif($8, '')
         where id = $9
         returning id`,
        [
          lead.fullName,
          lead.email ?? "",
          lead.phone ?? "",
          lead.company ?? "",
          lead.jobTitle ?? "",
          lead.website ?? "",
          lead.source ?? "",
          lead.notes ?? "",
          req.params.id,
        ],
      ),
    );

    // Nothing updated: the lead doesn't exist, or this user may not change it.
    if (result.rowCount === 0)
      throw new AppError(STATUS_CODE.NOT_FOUND, "Lead not found");

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Lead updated",
      data: null,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
