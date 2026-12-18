import Joi from "joi";

const uuid = Joi.string()
  .guid()
  .messages({ "string.guid": "{#label} must be a valid id" });

// :id in the URL
export const emailListIdSchema = Joi.object({
  id: uuid.required().label("List id"),
});

// POST /email-lists
export const createEmailListSchema = Joi.object({
  name: Joi.string().trim().max(200).required().messages({
    "string.empty": "Name the list first.",
    "any.required": "Name the list first.",
  }),
  description: Joi.string().trim().max(1000).allow("", null),
});

// GET /email-lists/:id/leads?limit=200  (no limit = every lead, for Export)
export const emailListLeadsQuerySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100000),
});

// POST /email-lists/:id/leads
export const addLeadsToListSchema = Joi.object({
  leadIds: Joi.array()
    .items(uuid.label("Lead id"))
    .min(1)
    .max(5000)
    .unique()
    .required()
    .messages({
      "array.min": "Select at least one lead.",
      "array.max": "You can add at most 5000 leads at a time.",
      "any.required": "Select at least one lead.",
    }),
});
