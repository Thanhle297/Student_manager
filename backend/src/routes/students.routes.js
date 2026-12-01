import { Router } from "express";
import {
  listStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent,
  listStudentsQuery,
  createStudentSchema,
  updateStudentSchema,
} from "../controllers/students.controller.js";
import { authMiddleware } from "../middlewares/auth.js";
import { roleMiddleware } from "../middlewares/role.js";
import { validate } from "../middlewares/validate.js";

const router = Router();
router.use(authMiddleware);

router.get("/", roleMiddleware("ADMIN", "LECTURER"), validate(listStudentsQuery, "query"), listStudents);
router.get("/:id", getStudent); // phân quyền theo từng sinh viên nằm trong controller
router.post("/", roleMiddleware("ADMIN"), validate(createStudentSchema), createStudent);
router.put("/:id", roleMiddleware("ADMIN"), validate(updateStudentSchema), updateStudent);
router.delete("/:id", roleMiddleware("ADMIN"), deleteStudent);

export default router;
