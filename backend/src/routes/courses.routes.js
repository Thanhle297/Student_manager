import { Router } from "express";
import {
  listCourses,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
  listCoursesQuery,
  createCourseSchema,
  updateCourseSchema,
} from "../controllers/courses.controller.js";
import { authMiddleware } from "../middlewares/auth.js";
import { roleMiddleware } from "../middlewares/role.js";
import { validate } from "../middlewares/validate.js";

const router = Router();
router.use(authMiddleware);

router.get("/", validate(listCoursesQuery, "query"), listCourses);
router.get("/:id", getCourse);
router.post("/", roleMiddleware("ADMIN"), validate(createCourseSchema), createCourse);
router.put("/:id", roleMiddleware("ADMIN"), validate(updateCourseSchema), updateCourse);
router.delete("/:id", roleMiddleware("ADMIN"), deleteCourse);

export default router;
