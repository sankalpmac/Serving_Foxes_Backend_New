import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// POST /api/v1/leads  (admin only, same as the old app)
// Body: { fullName, email?, phone?, company?, jobTitle?, website?, source?, notes? }
// Adds the lead and writes "Lead added" to its timeline.
export const createLead = async (req: Request, res: Response) => {
  try {
    const user = req.user!;
    const lead = req.body;

    const created = await queryAsUser(user.id, async (client) => {
      const result = await client.query(
        `insert into public.leads (full_name, email, phone, company, job_title, website, source, notes, created_by)
         values ($1, nullif($2, ''), nullif($3, ''), nullif($4, ''), nullif($5, ''), nullif($6, ''),
                 coalesce(nullif($7, ''), 'manual'), nullif($8, ''), $9)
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
          user.id,
        ],
      );
      const leadId = result.rows[0].id;

      await client.query(
        `insert into public.lead_events (lead_id, actor_id, actor_name, type)
         values ($1, $2, $3, 'created')`,
        [leadId, user.id, user.fullName ?? user.email],
      );

      return { id: leadId };
    });

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.CREATED,
      message: "Lead added",
      data: created,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
