import Joi from "joi";

const uuid = Joi.string()
  .guid()
  .messages({ "string.guid": "{#label} must be a valid id" });

// Optional text from a CSV cell: empty or missing is fine.
const text = (max: number) => Joi.string().trim().max(max).allow("", null);

// :id in the URL (the CSV source)
export const sourceIdSchema = Joi.object({
  id: uuid.required().label("CSV id"),
});

// POST /lead-import/check-phones
export const checkPhonesSchema = Joi.object({
  phones: Joi.array().items(Joi.string().max(100)).max(100000).required(),
});

// POST /lead-import/parse  (25 rows at a time, same as the old app)
export const parseRowsSchema = Joi.object({
  leads: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().max(500).allow("").required(),
        number: Joi.string().max(50),
        email: Joi.string().max(500),
        phone: Joi.string().max(100),
        website: Joi.string().max(1000),
        country: Joi.string().max(100),
      }),
    )
    .min(1)
    .max(25)
    .required(),
});

// POST /lead-import/sources
export const createSourceSchema = Joi.object({
  fileName: Joi.string().trim().max(255).required(),
  totalRows: Joi.number().integer().min(0).required(),
});

// POST /lead-import/sources/:id/leads  (500 rows at a time)
export const saveLeadsSchema = Joi.object({
  leads: Joi.array()
    .items(
      Joi.object({
        fullName: Joi.string().trim().max(500).required(),
        email: text(500),
        phone: text(100),
        company: text(500),
        jobTitle: text(500),
        website: text(1000),
        phoneType: text(50),
        chStatus: text(100),
        chNumber: text(50),
        parserScore: Joi.number().allow(null),
        parserRoute: text(100),
      }),
    )
    .min(1)
    .max(500)
    .required(),
});
