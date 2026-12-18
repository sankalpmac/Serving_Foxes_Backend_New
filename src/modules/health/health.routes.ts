import { Router } from "express";
import { validate } from "../../middleware/validation.js";
import { getHealth } from "./controllers/getHealth.js";
import { getUserContext } from "./controllers/getUserContext.js";
import { userIdSchema } from "./health.validation.js";

const router = Router();

// All of these start with /api/v1/health (no login needed)
router.get("/", getHealth);

// Development-only check. Remove once real modules exist.
if (process.env.NODE_ENV !== "production") {
  router.get(
    "/as-user/:userId",
    validate(userIdSchema, "params"),
    getUserContext,
  );
}

export default router;
