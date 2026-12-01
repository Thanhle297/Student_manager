import { Router } from "express";
import {
  facultySummary,
  courseSummary,
  gradeDistribution,
  topStudents,
  listWarnings,
  exportWarnings,
  summaryQuery,
  gradeDistributionQuery,
  topStudentsQuery,
  warningsQuery,
} from "../controllers/analytics.controller.js";
import { authMiddleware } from "../middlewares/auth.js";
import { roleMiddleware } from "../middlewares/role.js";
import { validate } from "../middlewares/validate.js";

const router = Router();
router.use(authMiddleware);

const staff = roleMiddleware("ADMIN", "LECTURER");
router.get("/faculty-summary", staff, validate(summaryQuery, "query"), facultySummary);
router.get("/course-summary", staff, validate(summaryQuery, "query"), courseSummary);
router.get("/grade-distribution", staff, validate(gradeDistributionQuery, "query"), gradeDistribution);
router.get("/top-students", staff, validate(topStudentsQuery, "query"), topStudents);

router.get("/warnings", roleMiddleware("ADMIN"), validate(warningsQuery, "query"), listWarnings);
router.get("/warnings/export", roleMiddleware("ADMIN"), validate(warningsQuery, "query"), exportWarnings);

export default router;
