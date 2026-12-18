import { NextFunction, Request, Response } from "express";
import Joi from "joi";
import { STATUS_CODE } from "../common/constants.js";
import { sendError } from "../common/error.js";

// Checks req.body (or req.query / req.params) with a Joi schema before the controller runs.
//   router.post("/", validate(createUserSchema), createUser)              -> checks body
//   router.get("/:id", validate(userIdSchema, "params"), getUserById)   -> checks params
export const validate = (
  schema: Joi.ObjectSchema,
  part: "body" | "query" | "params" = "body",
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { value, error } = schema.validate(req[part] ?? {}, {
      abortEarly: false, // show every wrong field, not just the first
      errors: { wrap: { label: false } }, // email is required  (not "email" is required)
    });

    if (error) {
      return sendError(res, {
        statusCode: STATUS_CODE.BAD_REQUEST,
        message: error.details[0].message,
        data: error.details.map((detail) => ({
          field: detail.path.join("."),
          message: detail.message,
        })),
      });
    }

    // Put the cleaned values back (trimmed, lowercased, defaults added).
    if (part === "query") {
      Object.defineProperty(req, "query", { value, writable: true }); // req.query is read-only in Express 5
    } else {
      req[part] = value;
    }
    next();
  };
};
