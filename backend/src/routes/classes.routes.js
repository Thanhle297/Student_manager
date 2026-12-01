import { Router } from "express";
import {
  listClasses,
  getClass,
  listClassEnrollments,
  createClass,
  lockClass,
  unlockClass,
  listClassesQuery,
  createClassSchema,
} from "../controllers/classes.controller.js";
import { authMiddleware } from "../middlewares/auth.js";
import { roleMiddleware } from "../middlewares/role.js";
import { validate } from "../middlewares/validate.js";

const router = Router();
router.use(authMiddleware, roleMiddleware("ADMIN", "LECTURER"));

router.get("/", validate(listClassesQuery, "query"), listClasses);
router.get("/:id", getClass);
router.get("/:id/enrollments", listClassEnrollments);
router.post("/", roleMiddleware("ADMIN"), validate(createClassSchema), createClass);
router.patch("/:id/lock", lockClass);
router.patch("/:id/unlock", roleMiddleware("ADMIN"), unlockClass);

export default router;
