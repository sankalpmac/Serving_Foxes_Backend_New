import { Router } from "express";
import { auth } from "../../middleware/auth.js";
import { getDashboardStats } from "./controllers/getDashboardStats.js";

const router = Router();

// All of these start with /api/v1/dashboard
router.get("/stats", auth, getDashboardStats);

export default router;
