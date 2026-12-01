import { Router } from "express";
import {
  login,
  changePassword,
  loginSchema,
  changePasswordSchema,
} from "../controllers/auth.controller.js";
import { authMiddleware } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const router = Router();

router.post("/login", validate(loginSchema), login);
router.post("/change-password", authMiddleware, validate(changePasswordSchema), changePassword);

export default router;
