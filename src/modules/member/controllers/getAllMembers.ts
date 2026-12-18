import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { getMainRole } from "../../../common/helpers.js";
import { sendResponse } from "../../../common/response.js";

// GET /api/v1/members  (admin)
// Everyone who signed up, newest first, with their role and extra access.
export const getAllMembers = async (req: Request, res: Response) => {
  try {
    const result = await queryAsUser(req.user!.id, (client) =>
      client.query(
        `select p.id, p.email, p.full_name as "fullName", p.status, p.created_at as "createdAt",
                coalesce(array_agg(r.role::text) filter (where r.role is not null), '{}') as roles,
                exists (select 1 from public.warm_flow_access w where w.user_id = p.id) as "warmFlow",
                exists (select 1 from public.interested_leads_access i where i.user_id = p.id) as "interestedLeads"
         from public.profiles p
         left join public.user_roles r on r.user_id = p.id
         group by p.id
         order by p.created_at desc`,
      ),
    );

    const members = result.rows.map(({ roles, ...member }) => ({
      ...member,
      role: getMainRole(roles),
    }));

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Members fetched successfully",
      data: members,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
