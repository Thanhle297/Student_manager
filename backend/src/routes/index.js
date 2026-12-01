import { Router } from "express";
import authRoutes from "./auth.routes.js";
import studentRoutes from "./students.routes.js";
import courseRoutes from "./courses.routes.js";
import classRoutes from "./classes.routes.js";
import enrollmentRoutes from "./enrollments.routes.js";
import analyticsRoutes from "./analytics.routes.js";
import metaRoutes from "./meta.routes.js";
import adminRoutes from "./admin.routes.js";

const router = Router();

router.get("/health", (_req, res) => res.json({ status: "ok" }));
router.use("/auth", authRoutes);
router.use("/students", studentRoutes);
router.use("/courses", courseRoutes);
router.use("/classes", classRoutes);
router.use("/enrollments", enrollmentRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/meta", metaRoutes);
router.use("/admin", adminRoutes);

export default router;
