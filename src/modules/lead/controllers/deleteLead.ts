import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { AppError, handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// DELETE /api/v1/leads/:id  (managers)
// Removes the lead and its history for good. The database refuses leads with a future
// follow-up or an "interested"/"callback" outcome, and its message is passed on to the user.
export const deleteLead = async (req: Request, res: Response) => {
  try {
    const result = await queryAsUser(req.user!.id, (client) =>
      client.query(
        "delete from public.leads where id = $1 returning full_name",
        [req.params.id],
      ),
    );

    // Nothing deleted: the lead doesn't exist, or this user may not delete it.
    if (result.rowCount === 0)
      throw new AppError(STATUS_CODE.NOT_FOUND, "Lead not found");

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "1 lead deleted",
      data: null,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
