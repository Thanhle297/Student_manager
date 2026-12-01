import { z } from "zod";
import { Student } from "../models/Student.js";
import { Program } from "../models/Program.js";
import { AppError } from "../utils/AppError.js";
import { nextId } from "../utils/ids.js";
import { paginationShape, skipOf, pageResult } from "../utils/pagination.js";
import { lecturerStudentIds, lecturerCanSeeStudent } from "../services/access.js";

const notDeleted = { is_deleted: { $ne: true } };

export const listStudentsQuery = z.object({
  q: z.string().trim().min(1).optional(),
  faculty: z.string().optional(),
  cohort: z.string().optional(),
  class_admin: z.string().optional(),
  status: z.enum(["ACTIVE", "GRADUATED"]).optional(),
  ...paginationShape,
});

const contactSchema = z.object({
  email: z.email().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
});

export const createStudentSchema = z.object({
  student_code: z.string().min(1),
  full_name: z.string().trim().min(1),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày sinh phải có dạng YYYY-MM-DD"),
  gender: z.string().min(1),
  faculty: z.string().min(1),
  program_id: z.string().min(1),
  cohort: z.string().regex(/^K\d+$/, "Khóa học có dạng K74"),
  class_group: z.string().min(1),
  class_admin: z.string().min(1),
  contact: contactSchema.optional(),
});

export const updateStudentSchema = createStudentSchema
  .omit({ student_code: true, program_id: true })
  .extend({ status: z.enum(["ACTIVE", "GRADUATED"]) })
  .partial();

export async function listStudents(req, res) {
  const { q, faculty, cohort, class_admin, status, page, limit } = req.validQuery;
  const filter = { ...notDeleted };
  if (q) filter.$text = { $search: q };
  if (faculty) filter.faculty = faculty;
  if (cohort) filter.cohort = cohort;
  if (class_admin) filter.class_admin = class_admin;
  if (status) filter.status = status;
  if (req.user.role === "LECTURER") {
    filter._id = { $in: await lecturerStudentIds(req.user.profileId) };
  }

  const [items, total] = await Promise.all([
    Student.find(filter).sort({ student_code: 1 }).skip(skipOf({ page, limit })).limit(limit).lean(),
    Student.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, { page, limit }));
}

export async function getStudent(req, res) {
  const student = await Student.findOne({ _id: req.params.id, ...notDeleted }).lean();
  if (!student) throw new AppError(404, "Không tìm thấy sinh viên");

  const { role, profileId } = req.user;
  if (role === "STUDENT" && student._id !== profileId) {
    throw new AppError(403, "Bạn chỉ được xem thông tin cá nhân");
  }
  if (role === "LECTURER" && !(await lecturerCanSeeStudent(profileId, student._id))) {
    throw new AppError(403, "Sinh viên không thuộc lớp bạn giảng dạy");
  }
  res.json(student);
}

export async function createStudent(req, res) {
  const body = req.body;
  const program = await Program.findOne({ program_id: body.program_id }).lean();
  if (!program) throw new AppError(404, "Không tìm thấy chương trình đào tạo");

  const now = new Date().toISOString();
  const student = await Student.create({
    ...body,
    _id: await nextId(Student, "stu_", 6),
    // Extended Reference: sao chép các trường thường dùng từ programs.
    program_name: program.program_name,
    language: program.language,
    major_code: program.major_code,
    major: program.major_name,
    year_level: 1,
    status: "ACTIVE",
    graduated_on_time: null,
    academic_summary: {
      cumulative_gpa_4: 0,
      cumulative_gpa_10: 0,
      credits_earned: 0,
      required_credits: program.required_credits,
      warning_level: 0,
    },
    created_at: now,
    updated_at: now,
  });
  res.status(201).json(student);
}

export async function updateStudent(req, res) {
  const { contact, ...rest } = req.body;
  const $set = { ...rest, updated_at: new Date().toISOString() };
  for (const [key, value] of Object.entries(contact ?? {})) $set[`contact.${key}`] = value;

  const student = await Student.findOneAndUpdate(
    { _id: req.params.id, ...notDeleted },
    { $set },
    { new: true, runValidators: true }
  );
  if (!student) throw new AppError(404, "Không tìm thấy sinh viên");
  res.json(student);
}

export async function deleteStudent(req, res) {
  const now = new Date().toISOString();
  const student = await Student.findOneAndUpdate(
    { _id: req.params.id, ...notDeleted },
    { $set: { is_deleted: true, deleted_at: now, updated_at: now } }
  );
  if (!student) throw new AppError(404, "Không tìm thấy sinh viên");
  res.json({ message: "Đã xóa sinh viên (xóa mềm)" });
}
