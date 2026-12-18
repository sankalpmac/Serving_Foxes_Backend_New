import { Router } from "express";
import authRoutes from "../modules/auth/auth.routes.js";
import dashboardRoutes from "../modules/dashboard/dashboard.routes.js";
import healthRoutes from "../modules/health/health.routes.js";
import memberRoutes from "../modules/member/member.routes.js";
import leadRoutes from "../modules/lead/lead.routes.js";
import emailListRoutes from "../modules/emailList/emailList.routes.js";
import leadImportRoutes from "../modules/leadImport/leadImport.routes.js";

const router = Router();

// Add one line here for each new module, for example:
//   import userRoutes from "../modules/user/user.routes.js";
//   router.use("/users", userRoutes);
router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/members", memberRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/leads", leadRoutes);
router.use("/email-lists", emailListRoutes);
router.use("/lead-import", leadImportRoutes);

export default router;
