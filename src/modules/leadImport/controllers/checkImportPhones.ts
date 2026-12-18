import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// POST /api/v1/lead-import/check-phones  (admin)
// Body: { phones }. Returns the phone keys (last 10 digits) that are already in Leads,
// and the ones whose lead has a follow-up or a "callback"/"interested" outcome
// (those rows are saved without the Lead Parser check, same as the old app).
export const checkImportPhones = async (req: Request, res: Response) => {
  try {
    const { phones } = req.body;

    const data = await queryAsUser(req.user!.id, async (client) => {
      const existing = await client.query(
        "select public.existing_phones($1::text[]) as key",
        [phones],
      );
      const followUps = await client.query(
        "select public.follow_up_import_phones($1::text[]) as key",
        [phones],
      );
      return {
        existing: existing.rows.map((row) => row.key),
        followUps: followUps.rows.map((row) => row.key),
      };
    });

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Phones checked",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
