import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// POST /api/v1/lead-import/sources  (admin)
// Body: { fileName, totalRows }. Starts an import: every lead saved from this file is
// tagged with this CSV, so it shows up in the CSV files tab and the "CSV file" filter.
export const createImportSource = async (req: Request, res: Response) => {
  try {
    const { fileName, totalRows } = req.body;

    const result = await queryAsUser(req.user!.id, (client) =>
      client.query(
        `insert into public.csv_sources (label, file_name, total_rows, created_by)
         values (regexp_replace($1, '\\.csv$', '', 'i'), $1, $2, $3)
         returning id`,
        [fileName, totalRows, req.user!.id],
      ),
    );

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.CREATED,
      message: "Import started",
      data: { sourceId: result.rows[0].id },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
