import { Router } from "express";
import { allowRoles, auth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validation.js";
import { addLeadsToEmailList } from "./controllers/addLeadsToEmailList.js";
import { createEmailList } from "./controllers/createEmailList.js";
import { getAllEmailLists } from "./controllers/getAllEmailLists.js";
import { getEmailListLeads } from "./controllers/getEmailListLeads.js";
import {
  addLeadsToListSchema,
  createEmailListSchema,
  emailListIdSchema,
  emailListLeadsQuerySchema,
} from "./emailList.validation.js";

const router = Router();

// All of these start with /api/v1/email-lists and are for managers (Admin and Team Leader)
router.use(auth, allowRoles("admin", "senior_consultant"));

router.get("/", getAllEmailLists);
router.post("/", validate(createEmailListSchema), createEmailList);
router.get(
  "/:id/leads",
  validate(emailListIdSchema, "params"),
  validate(emailListLeadsQuerySchema, "query"),
  getEmailListLeads,
);
router.post(
  "/:id/leads",
  validate(emailListIdSchema, "params"),
  validate(addLeadsToListSchema),
  addLeadsToEmailList,
);

export default router;
