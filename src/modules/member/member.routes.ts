import { Router } from "express";
import { allowRoles, auth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validation.js";
import { getAllMembers } from "./controllers/getAllMembers.js";
import { updateInterestedLeadsAccess } from "./controllers/updateInterestedLeadsAccess.js";
import { updateMemberRole } from "./controllers/updateMemberRole.js";
import { updateMemberStatus } from "./controllers/updateMemberStatus.js";
import { updateWarmFlowAccess } from "./controllers/updateWarmFlowAccess.js";
import {
  memberIdSchema,
  updateAccessSchema,
  updateRoleSchema,
  updateStatusSchema,
} from "./member.validation.js";

const router = Router();

// All of these start with /api/v1/members and are for admins only
router.use(auth, allowRoles("admin"));

router.get("/", getAllMembers);
router.patch(
  "/:id/status",
  validate(memberIdSchema, "params"),
  validate(updateStatusSchema),
  updateMemberStatus,
);
router.patch(
  "/:id/role",
  validate(memberIdSchema, "params"),
  validate(updateRoleSchema),
  updateMemberRole,
);
router.patch(
  "/:id/warm-flow",
  validate(memberIdSchema, "params"),
  validate(updateAccessSchema),
  updateWarmFlowAccess,
);
router.patch(
  "/:id/interested-leads",
  validate(memberIdSchema, "params"),
  validate(updateAccessSchema),
  updateInterestedLeadsAccess,
);

export default router;
