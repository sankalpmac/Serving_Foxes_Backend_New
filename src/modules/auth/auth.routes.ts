import { Router } from "express";
import { auth, authAllowPending } from "../../middleware/auth.js";
import { validate } from "../../middleware/validation.js";
import { changePasswordSchema, loginSchema } from "./auth.validation.js";
import { changePassword } from "./controllers/changePassword.js";
import { getMe } from "./controllers/getMe.js";
import { login } from "./controllers/login.js";

const router = Router();

// All of these start with /api/v1/auth
router.post("/login", validate(loginSchema), login);
router.get("/me", authAllowPending, getMe);
router.post(
  "/change-password",
  auth,
  validate(changePasswordSchema),
  changePassword,
);

export default router;
