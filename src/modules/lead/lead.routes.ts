import { Router } from "express";
import { allowRoles, auth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validation.js";
import { assignLeads } from "./controllers/assignLeads.js";
import { createLead } from "./controllers/createLead.js";
import { deleteLead } from "./controllers/deleteLead.js";
import { getAllLeads } from "./controllers/getAllLeads.js";
import { getLeadById } from "./controllers/getLeadById.js";
import { getLeadFilterOptions } from "./controllers/getLeadFilterOptions.js";
import { getLeadTimeline } from "./controllers/getLeadTimeline.js";
import { markLeadRepliesRead } from "./controllers/markLeadRepliesRead.js";
import { pickLeads } from "./controllers/pickLeads.js";
import { updateLead } from "./controllers/updateLead.js";
import { getLeadsByIds } from "./controllers/getLeadsByIds.js";

import {
  assignLeadsSchema,
  leadFormSchema,
  leadIdSchema,
  listLeadsQuerySchema,
  pickLeadsQuerySchema,
  timelineQuerySchema,
  leadIdsSchema,
} from "./lead.validation.js";

const router = Router();

// All of these start with /api/v1/leads and need a login
router.use(auth);

router.get("/", validate(listLeadsQuerySchema, "query"), getAllLeads);
router.get("/filter-options", getLeadFilterOptions);
router.get(
  "/pick",
  allowRoles("admin", "senior_consultant"),
  validate(pickLeadsQuerySchema, "query"),
  pickLeads,
);
router.post(
  "/assign",
  allowRoles("admin", "senior_consultant"),
  validate(assignLeadsSchema),
  assignLeads,
);
router.post("/", allowRoles("admin"), validate(leadFormSchema), createLead);
router.get("/:id", validate(leadIdSchema, "params"), getLeadById);
router.get(
  "/:id/timeline",
  validate(leadIdSchema, "params"),
  validate(timelineQuerySchema, "query"),
  getLeadTimeline,
);
router.patch(
  "/:id",
  validate(leadIdSchema, "params"),
  validate(leadFormSchema),
  updateLead,
);
router.delete(
  "/:id",
  allowRoles("admin", "senior_consultant"),
  validate(leadIdSchema, "params"),
  deleteLead,
);
router.post(
  "/:id/mark-replies-read",
  validate(leadIdSchema, "params"),
  markLeadRepliesRead,
);
router.post(
  "/by-ids",
  allowRoles("admin", "senior_consultant"),
  validate(leadIdsSchema),
  getLeadsByIds,
);

export default router;
