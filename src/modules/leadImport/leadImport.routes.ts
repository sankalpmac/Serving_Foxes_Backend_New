import { Router } from "express";
import { allowRoles, auth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validation.js";
import { checkImportPhones } from "./controllers/checkImportPhones.js";
import { createImportSource } from "./controllers/createImportSource.js";
import { finishImport } from "./controllers/finishImport.js";
import { parseImportRows } from "./controllers/parseImportRows.js";
import { saveImportLeads } from "./controllers/saveImportLeads.js";
import {
  checkPhonesSchema,
  createSourceSchema,
  parseRowsSchema,
  saveLeadsSchema,
  sourceIdSchema,
} from "./leadImport.validation.js";

const router = Router();

// All of these start with /api/v1/lead-import. Only the Admin may add leads (same as the old app).
// The page calls them in this order: check-phones, parse (25 rows at a time),
// sources (start), sources/:id/leads (500 at a time), sources/:id/finish.
router.use(auth, allowRoles("admin"));

router.post("/check-phones", validate(checkPhonesSchema), checkImportPhones);
router.post("/parse", validate(parseRowsSchema), parseImportRows);
router.post("/sources", validate(createSourceSchema), createImportSource);
router.post(
  "/sources/:id/leads",
  validate(sourceIdSchema, "params"),
  validate(saveLeadsSchema),
  saveImportLeads,
);
router.post(
  "/sources/:id/finish",
  validate(sourceIdSchema, "params"),
  finishImport,
);

export default router;
