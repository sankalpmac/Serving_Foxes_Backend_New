import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// GET /api/v1/leads?page=1&pageSize=100&search=...&assignee=...  (signed in)
// One page of leads plus the total that match the filters.
// The database function search_leads does the filtering (same as the old app):
// managers see every lead, everyone else only their own. Archived leads are always hidden.
export const getAllLeads = async (req: Request, res: Response) => {
  try {
    const query = req.query as Record<string, any>;
    const page: number = query.page;
    const pageSize: number = query.pageSize;

    // search_leads expects these names
    const filters = {
      search: query.search,
      assignee: query.assignee,
      call_status: query.callStatus,
      lead_status: query.leadStatus,
      source: query.source,
      outcome: query.outcome,
      list: query.list,
      csv_source: query.csvFile,
      contact: query.contact,
      called: query.called,
      added: query.added,
      follow_up: query.followUp,
      tz: query.timeZone,
    };

    const result = await queryAsUser(req.user!.id, (client) =>
      client.query(
        `select id, full_name as "fullName", email, phone, company, job_title as "jobTitle", website,
                source, status, notes, assigned_to as "assignedTo", call_status as "callStatus",
                last_call_outcome as "lastCallOutcome", last_called_at as "lastCalledAt",
                created_at as "createdAt", follow_up_at as "followUpAt", extra_emails as "extraEmails",
                unread_reply_at as "unreadReplyAt", total_count::int as "totalCount"
         from public.search_leads($1::jsonb, $2, $3)`,
        [JSON.stringify(filters), pageSize, (page - 1) * pageSize],
      ),
    );

    const total = result.rows[0]?.totalCount ?? 0;
    const leads = result.rows.map(
      ({ totalCount: _totalCount, ...lead }) => lead,
    );

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Leads fetched successfully",
      data: { leads, total, page, pageSize },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
