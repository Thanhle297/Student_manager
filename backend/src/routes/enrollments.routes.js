import { Router } from "express";
import {
  getStudentTranscript,
  updateGrades,
  updateGradesSchema,
} from "../controllers/enrollments.controller.js";
import { authMiddleware } from "../middlewares/auth.js";
import { roleMiddleware } from "../middlewares/role.js";
import { validate } from "../middlewares/validate.js";

const router = Router();
router.use(authMiddleware);

router.get("/student/:code", getStudentTranscript); // sinh viên chỉ xem của mình (kiểm tra trong controller)
router.patch(
  "/:id/grades",
  roleMiddleware("ADMIN", "LECTURER"),
  validate(updateGradesSchema),
  updateGrades
);

export default router;
