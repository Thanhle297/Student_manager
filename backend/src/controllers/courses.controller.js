import { z } from "zod";
import { Course } from "../models/Course.js";
import { AppError } from "../utils/AppError.js";
import { nextId } from "../utils/ids.js";
import { paginationShape, skipOf, pageResult } from "../utils/pagination.js";
import { isValidWeights } from "../services/grading.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listCoursesQuery = z.object({
  q: z.string().trim().min(1).optional(),
  faculty: z.string().optional(),
  knowledge_block: z.string().optional(),
  course_type: z.enum(["COMPULSORY", "ELECTIVE", "CONDITIONAL"]).optional(),
  is_active: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
  ...paginationShape,
});

const policyItem = z.object({
  type: z.string().min(1),
  label: z.string().min(1),
  weight: z.number().min(0).max(1),
});

export const createCourseSchema = z.object({
  course_code: z.string().trim().min(1),
  course_name: z.string().trim().min(1),
  credits: z.number().int().min(0).max(20),
  knowledge_block: z.string().min(1),
  course_type: z.enum(["COMPULSORY", "ELECTIVE", "CONDITIONAL"]),
  is_counted_in_gpa: z.boolean(),
  faculty: z.string().min(1),
  major_codes: z.array(z.string()).default([]),
  applicable_classes: z.array(z.string()).default([]),
  grading_policy: z.array(policyItem).min(1),
  exam_eligibility_rules: z
    .object({
      min_attendance: z.number().min(0).max(10).default(5.0),
      min_midterm: z.number().min(0).max(10).default(3.0),
      min_passing_score_10: z.number().min(0).max(10).default(4.0),
    })
    .prefault({}),
  prerequisites: z.array(z.string()).default([]),
});

export const updateCourseSchema = createCourseSchema.partial();

function assertWeights(policy) {
  if (policy && !isValidWeights(policy)) {
    throw new AppError(422, "Tổng trọng số điểm thành phần phải bằng 1.0");
  }
}

export async function listCourses(req, res) {
  const { q, faculty, knowledge_block, course_type, is_active, page, limit } = req.validQuery;
  const filter = {};
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ course_name: re }, { course_code: re }];
  }
  if (faculty) filter.faculty = faculty;
  if (knowledge_block) filter.knowledge_block = knowledge_block;
  if (course_type) filter.course_type = course_type;
  if (is_active !== undefined) filter.is_active = is_active;

  const [items, total] = await Promise.all([
    Course.find(filter).sort({ course_code: 1 }).skip(skipOf({ page, limit })).limit(limit).lean(),
    Course.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, { page, limit }));
}

export async function getCourse(req, res) {
  const course = await Course.findById(req.params.id).lean();
  if (!course) throw new AppError(404, "Không tìm thấy học phần");
  res.json(course);
}

export async function createCourse(req, res) {
  assertWeights(req.body.grading_policy);
  if (await Course.exists({ course_code: req.body.course_code })) {
    throw new AppError(409, "Mã học phần đã tồn tại");
  }
  const course = await Course.create({
    ...req.body,
    _id: await nextId(Course, "course_", 4),
    is_active: true,
    created_at: new Date().toISOString(),
  });
  res.status(201).json(course);
}

export async function updateCourse(req, res) {
  assertWeights(req.body.grading_policy);
  const course = await Course.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!course) throw new AppError(404, "Không tìm thấy học phần");
  res.json(course);
}

// Xóa mềm: ngừng hoạt động để không ảnh hưởng bảng điểm đã có.
export async function deleteCourse(req, res) {
  const course = await Course.findByIdAndUpdate(req.params.id, { $set: { is_active: false } });
  if (!course) throw new AppError(404, "Không tìm thấy học phần");
  res.json({ message: "Đã ngừng hoạt động học phần (xóa mềm)" });
}
