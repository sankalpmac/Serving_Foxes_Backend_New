import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { AppError, handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// POST /api/v1/lead-import/sources/:id/finish  (admin)
// Records how many leads were saved. If none were, the empty CSV entry is removed
// instead of being left at zero leads (same as the old app).
export const finishImport = async (req: Request, res: Response) => {
  try {
    const sourceId = req.params.id;

    const saved = await queryAsUser(req.user!.id, async (client) => {
      const count = await client.query(
        "select count(*)::int as saved from public.csv_source_leads where source_id = $1",
        [sourceId],
      );
      const savedCount: number = count.rows[0].saved;

      const result =
        savedCount === 0
          ? await client.query("delete from public.csv_sources where id = $1", [
              sourceId,
            ])
          : await client.query(
              "update public.csv_sources set created_rows = $2 where id = $1",
              [sourceId, savedCount],
            );
      if (result.rowCount === 0)
        throw new AppError(STATUS_CODE.NOT_FOUND, "CSV not found");

      return savedCount;
    });

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Import finished",
      data: { saved },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
