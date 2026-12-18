import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { AppError, handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// POST /api/v1/lead-import/sources/:id/leads  (admin)
// Body: { leads } (up to 500, already checked). Saves them, tags them with the CSV
// and writes "Lead added" to each timeline — all or nothing for this batch.
export const saveImportLeads = async (req: Request, res: Response) => {
  try {
    const user = req.user!;
    const sourceId = req.params.id;
    const { leads } = req.body;

    const saved = await queryAsUser(user.id, async (client) => {
      const source = await client.query(
        "select file_name from public.csv_sources where id = $1 and deleting_at is null",
        [sourceId],
      );
      if (source.rowCount === 0)
        throw new AppError(STATUS_CODE.NOT_FOUND, "CSV not found");

      const inserted = await client.query(
        `insert into public.leads (full_name, email, phone, company, job_title, website, source, created_by,
                                   phone_type, ch_status, ch_number, parser_score, parser_route)
         select x."fullName", nullif(x.email, ''), nullif(x.phone, ''), nullif(x.company, ''),
                nullif(x."jobTitle", ''), nullif(x.website, ''), 'csv:' || $2, $3,
                nullif(x."phoneType", ''), nullif(x."chStatus", ''), nullif(x."chNumber", ''),
                x."parserScore", nullif(x."parserRoute", '')
         from jsonb_to_recordset($1::jsonb) as x(
           "fullName" text, email text, phone text, company text, "jobTitle" text, website text,
           "phoneType" text, "chStatus" text, "chNumber" text, "parserScore" numeric, "parserRoute" text)
         returning id`,
        [JSON.stringify(leads), source.rows[0].file_name, user.id],
      );
      const leadIds = inserted.rows.map((row) => row.id);

      await client.query(
        `insert into public.csv_source_leads (source_id, lead_id)
         select $1, unnest($2::uuid[])`,
        [sourceId, leadIds],
      );
      await client.query(
        `insert into public.lead_events (lead_id, actor_id, actor_name, type)
         select unnest($1::uuid[]), $2, $3, 'created'`,
        [leadIds, user.id, user.fullName ?? user.email],
      );

      return leadIds.length;
    });

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: `${saved} leads saved`,
      data: { saved },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
