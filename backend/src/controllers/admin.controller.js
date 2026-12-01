import { z } from "zod";
import { User } from "../models/User.js";
import { Student } from "../models/Student.js";
import { LearningLog } from "../models/LearningLog.js";
import { AppError } from "../utils/AppError.js";
import { paginationShape, skipOf, pageResult } from "../utils/pagination.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listAccountsQuery = z.object({
  q: z.string().trim().min(1).optional(),
  role: z.enum(["ADMIN", "LECTURER", "STUDENT"]).optional(),
  ...paginationShape,
});

export const listLogsQuery = z.object({
  student_code: z.string().trim().min(1, "Bắt buộc nhập mã sinh viên"),
  event_type: z
    .enum(["ATTENDANCE_RECORDED", "ASSIGNMENT_SUBMITTED", "MATERIAL_VIEWED", "GRADE_UPDATED"])
    .optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  ...paginationShape,
});

// Không bao giờ trả password_hash ra ngoài.
export async function listAccounts(req, res) {
  const { q, role, page, limit } = req.validQuery;
  const filter = {};
  if (role) filter.role = role;
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ username: re }, { email: re }];
  }
  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ role: 1, username: 1 })
      .skip(skipOf({ page, limit }))
      .limit(limit)
      .select("-password_hash")
      .lean(),
    User.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, { page, limit }));
}

// timestamp là Date; Mongoose tự ép chuỗi ISO của from/to sang Date.
export async function listLearningLogs(req, res) {
  const { student_code, event_type, from, to, page, limit } = req.validQuery;
  const student = await Student.findOne({ student_code }).select("_id").lean();
  if (!student) throw new AppError(404, "Không tìm thấy sinh viên");

  const filter = { student_id: student._id };
  if (event_type) filter.event_type = event_type;
  if (from || to) {
    filter.timestamp = {};
    if (from) filter.timestamp.$gte = from;
    if (to) filter.timestamp.$lte = to;
  }
  const [items, total] = await Promise.all([
    LearningLog.find(filter).sort({ timestamp: -1 }).skip(skipOf({ page, limit })).limit(limit).lean(),
    LearningLog.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, { page, limit }));
}
