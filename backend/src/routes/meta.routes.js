import { Router } from "express";
import { options } from "../controllers/meta.controller.js";
import { authMiddleware } from "../middlewares/auth.js";

const router = Router();
router.use(authMiddleware);
router.get("/options", options);

export default router;
