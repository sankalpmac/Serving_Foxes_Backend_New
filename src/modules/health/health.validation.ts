import Joi from "joi";

// GET /health/as-user/:userId
export const userIdSchema = Joi.object({
  userId: Joi.string().guid().required().messages({
    "string.guid": "userId must be a valid id",
  }),
});
