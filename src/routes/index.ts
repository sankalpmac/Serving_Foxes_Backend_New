import { Router } from "express";
import authRoutes from "../modules/auth/auth.routes.js";
import healthRoutes from "../modules/health/health.routes.js";

const router = Router();

// Add one line here for each new module, for example:
//   import userRoutes from "../modules/user/user.routes.js";
//   router.use("/users", userRoutes);
router.use("/health", healthRoutes);
router.use("/auth", authRoutes);

export default router;
