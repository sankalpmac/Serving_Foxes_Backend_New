import Joi from "joi";

// :id in the URL
export const memberIdSchema = Joi.object({
  id: Joi.string().guid().required().messages({
    "string.guid": "Member id is not valid",
  }),
});

// PATCH /members/:id/status
export const updateStatusSchema = Joi.object({
  status: Joi.string().valid("approved", "rejected").required().messages({
    "any.only": "Status must be approved or rejected",
    "any.required": "Status is required",
  }),
});

// PATCH /members/:id/role  (Admin is never given here, same as the old app)
export const updateRoleSchema = Joi.object({
  role: Joi.string()
    .valid("member", "senior_consultant", "hr_consultant")
    .required()
    .messages({
      "any.only":
        "Role must be Team member, Team Leader or HR / Quality consultant",
      "any.required": "Role is required",
    }),
});

// PATCH /members/:id/warm-flow  and  PATCH /members/:id/interested-leads
export const updateAccessSchema = Joi.object({
  allowed: Joi.boolean().required().messages({
    "any.required": "allowed (true or false) is required",
  }),
});
