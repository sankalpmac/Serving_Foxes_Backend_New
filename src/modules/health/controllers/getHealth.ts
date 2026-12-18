import { Request, Response } from "express";
import { queryAsAnon } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// GET /api/v1/health  (no login needed): is the API up and can it reach the database?
export const getHealth = async (req: Request, res: Response) => {
  try {
    const result = await queryAsAnon((client) =>
      client.query(
        "select current_setting('server_version') as version, now() as time",
      ),
    );

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "API and database are healthy",
      data: { database: "connected", ...result.rows[0] },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
