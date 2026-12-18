import Joi from "joi";

const uuid = Joi.string()
  .guid()
  .messages({ "string.guid": "{#label} must be a valid id" });

// GET /leads  (all query values are optional; "all" means "don't filter")
// The allowed values are the same ones the old app's filters send to search_leads.
export const listLeadsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().valid(100, 250, 500).default(100).messages({
    "any.only": "pageSize must be 100, 250 or 500",
  }),
  search: Joi.string().trim().max(200).allow("").default(""),
  assignee: Joi.alternatives(
    Joi.string().valid("all", "__unassigned__"),
    uuid,
  ).default("all"),
  callStatus: Joi.string()
    .valid("all", "not_called", "assigned", "called")
    .default("all"),
  leadStatus: Joi.string().max(100).default("all"),
  source: Joi.string().max(200).default("all"),
  outcome: Joi.string().max(100).default("all"),
  list: Joi.alternatives(
    Joi.string().valid("all", "__in_any__", "__in_none__"),
    uuid,
  ).default("all"),
  csvFile: Joi.alternatives(
    Joi.string().valid("all", "__in_none__"),
    uuid,
  ).default("all"),
  contact: Joi.string()
    .valid(
      "all",
      "has_email",
      "no_email",
      "has_phone",
      "no_phone",
      "has_website",
      "no_website",
      "needs_email",
      "finder_email",
      "unread_reply",
      "funding_sent",
      "energy_sent",
      "finder_not_found",
      "callable",
    )
    .default("all"),
  called: Joi.string().valid("all", "never", "7", "30", "stale").default("all"),
  added: Joi.string().valid("all", "7", "30", "older").default("all"),
  followUp: Joi.string()
    .valid("all", "any", "overdue", "today", "upcoming", "none")
    .default("all"),
  timeZone: Joi.string().max(64).default("UTC"), // so "due today" means today where the user is
});

// :id in the URL
export const leadIdSchema = Joi.object({
  id: uuid.required().label("Lead id"),
});

// POST /leads and PATCH /leads/:id
// Only the name is required, same as the old app. Empty boxes are saved as "no value".
const text = (max: number) => Joi.string().trim().max(max).allow("", null);

export const leadFormSchema = Joi.object({
  fullName: Joi.string().trim().max(200).required().messages({
    "string.empty": "A name is required.",
    "any.required": "A name is required.",
  }),
  email: text(255),
  phone: text(50),
  company: text(200),
  jobTitle: text(200),
  website: text(500),
  source: text(200),
  notes: text(5000),
});

// GET /leads/:id/timeline
export const timelineQuerySchema = Joi.object({
  timeZone: Joi.string().max(64).default("UTC"),
});

// POST /leads/assign
// memberId null = take the caller off these leads. override = admin moves leads that have a follow-up waiting.
export const assignLeadsSchema = Joi.object({
  leadIds: Joi.array()
    .items(uuid.label("Lead id"))
    .min(1)
    .max(5000)
    .unique()
    .required()
    .messages({
      "array.min": "Select at least one lead.",
      "array.max": "You can assign at most 5000 leads at a time.",
      "any.required": "Select at least one lead.",
    }),
  memberId: uuid.allow(null).required().label("Caller").messages({
    "any.required": "Choose a caller.",
  }),
  override: Joi.boolean().default(false),
});

// GET /leads/pick  (the same filters as the list, plus how many and whose leads)
export const pickLeadsQuerySchema = listLeadsQuerySchema.keys({
  count: Joi.number().integer().min(1).max(5000).default(10).messages({
    "number.base": "Enter how many leads to pick.",
    "number.min": "Pick at least 1 lead.",
    "number.max": "You can pick at most 5000 leads at a time.",
  }),
  owner: Joi.alternatives(Joi.string().valid("__unassigned__"), uuid)
    .required()
    .label("Owner"),
});

// POST /leads/by-ids  (Export selection)
export const leadIdsSchema = Joi.object({
  leadIds: Joi.array()
    .items(uuid.label("Lead id"))
    .min(1)
    .max(5000)
    .unique()
    .required()
    .messages({
      "array.min": "Select some leads first.",
      "array.max": "You can export at most 5000 leads at a time.",
      "any.required": "Select some leads first.",
    }),
});
