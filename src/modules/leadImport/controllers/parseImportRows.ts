import { Request, Response } from "express";
import { STATUS_CODE } from "../../../common/constants.js";
import { AppError, handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

const DEFAULT_PARSER_URL =
  "https://serving-foxes-lead-parser.onrender.com/api/ingest";
const PARSER_TIMEOUT_MS = 150_000; // the first batch can be slow while the parser wakes up

// POST /api/v1/lead-import/parse  (admin)
// Body: { leads } (up to 25). Sends the rows to the Lead Parser and returns its results,
// one per row, in the same order. The parser's token stays on the server.
export const parseImportRows = async (req: Request, res: Response) => {
  try {
    const { leads } = req.body;
    const token = process.env.LEAD_PARSER_INGEST_TOKEN;
    if (!token)
      throw new AppError(
        STATUS_CODE.BAD_GATEWAY,
        "The Lead Parser isn't connected yet (its access key is missing).",
      );

    let response: globalThis.Response;
    try {
      response = await fetch(
        process.env.LEAD_PARSER_URL || DEFAULT_PARSER_URL,
        {
          method: "POST",
          headers: {
            "x-ingest-token": token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ leads }),
          signal: AbortSignal.timeout(PARSER_TIMEOUT_MS),
        },
      );
    } catch (error) {
      console.error("Lead parser unreachable", error);
      throw new AppError(
        STATUS_CODE.BAD_GATEWAY,
        "The Lead Parser could not be reached.",
      );
    }

    if (!response.ok) {
      console.error(
        "Lead parser HTTP",
        response.status,
        (await response.text()).slice(0, 300),
      );
      throw new AppError(
        STATUS_CODE.BAD_GATEWAY,
        `The Lead Parser returned an error (${response.status}).`,
      );
    }

    const body = (await response.json()) as { results?: unknown[] };
    if (!Array.isArray(body.results) || body.results.length !== leads.length)
      throw new AppError(
        STATUS_CODE.BAD_GATEWAY,
        "The Lead Parser sent back an unexpected answer.",
      );

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Rows checked",
      data: { results: body.results },
    });
  } catch (error) {
    return handleError(res, error);
  }
};
