import { Router } from "express";
import {
  listAccounts,
  listLearningLogs,
  listAccountsQuery,
  listLogsQuery,
} from "../controllers/admin.controller.js";
import { authMiddleware } from "../middlewares/auth.js";
import { roleMiddleware } from "../middlewares/role.js";
import { validate } from "../middlewares/validate.js";

const router = Router();
router.use(authMiddleware, roleMiddleware("ADMIN"));

router.get("/accounts", validate(listAccountsQuery, "query"), listAccounts);
router.get("/learning-logs", validate(listLogsQuery, "query"), listLearningLogs);

export default router;
