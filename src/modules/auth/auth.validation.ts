import Joi from "joi";

// POST /auth/login
export const loginSchema = Joi.object({
  email: Joi.string()
    .trim()
    .lowercase()
    .email({ tlds: { allow: false } })
    .max(255)
    .required()
    .messages({
      "string.email": "Enter a valid email address",
      "string.empty": "Enter your email",
      "any.required": "Enter your email",
    }),
  password: Joi.string().max(72).required().messages({
    "string.empty": "Enter your password",
    "any.required": "Enter your password",
  }),
});

// POST /auth/change-password
export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().max(72).required().messages({
    "string.empty": "Enter your current password",
    "any.required": "Enter your current password",
  }),
  newPassword: Joi.string()
    .min(8)
    .max(72)
    .pattern(/[A-Za-z]/, "letter")
    .pattern(/\d/, "number")
    .required()
    .messages({
      "string.min": "New password must be at least 8 characters",
      "string.max": "New password must be at most 72 characters",
      "string.pattern.name": "New password must contain a {#name}",
      "string.empty": "Enter a new password",
      "any.required": "Enter a new password",
    }),
});
