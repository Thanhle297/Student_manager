import { z } from "zod";
import { Class } from "../models/Class.js";
import { Course } from "../models/Course.js";
import { Enrollment } from "../models/Enrollment.js";
import { Program } from "../models/Program.js";
import { Lecturer } from "../models/Lecturer.js";
import { AppError } from "../utils/AppError.js";
import { nextId } from "../utils/ids.js";
import { paginationShape, skipOf, pageResult } from "../utils/pagination.js";

export const listClassesQuery = z.object({
  semester: z.string().optional(),
  course_id: z.string().optional(),
  lecturer_id: z.string().optional(),
  cohort: z.string().optional(),
  is_locked: z.enum(["true", "false"]).transform((v) => v === "true").optional(),
  ...paginationShape,
});

export const createClassSchema = z.object({
  course_id: z.string().min(1),
  program_id: z.string().min(1),
  lecturer_id: z.string().regex(/^lec_\d+$/, "Mã giảng viên có dạng lec_0001"),
  semester: z.string().regex(/^\d{4}-\d$/, "Học kỳ có dạng 2025-2"),
  max_students: z.number().int().min(1).max(500),
  cohort: z.string().regex(/^K\d+$/, "Khóa học có dạng K74"),
  class_group: z.string().min(1),
  class_admin: z.string().min(1),
});

// Giảng viên chỉ thao tác trên lớp mình phụ trách.
function assertCanAccess(user, cls) {
  if (user.role === "LECTURER" && cls.lecturer_id !== user.profileId) {
    throw new AppError(403, "Lớp học phần không do bạn phụ trách");
  }
}

async function findClass(id) {
  const cls = await Class.findById(id);
  if (!cls) throw new AppError(404, "Không tìm thấy lớp học phần");
  return cls;
}

export async function listClasses(req, res) {
  const { semester, course_id, lecturer_id, cohort, is_locked, page, limit } = req.validQuery;
  const filter = {};
  if (semester) filter.semester = semester;
  if (course_id) filter.course_id = course_id;
  if (cohort) filter.cohort = cohort;
  if (is_locked !== undefined) filter.is_locked = is_locked;
  if (req.user.role === "LECTURER") filter.lecturer_id = req.user.profileId;
  else if (lecturer_id) filter.lecturer_id = lecturer_id;

  const [items, total] = await Promise.all([
    Class.find(filter).sort({ semester: -1, class_code: 1 }).skip(skipOf({ page, limit })).limit(limit).lean(),
    Class.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, { page, limit }));
}

export async function getClass(req, res) {
  const cls = await findClass(req.params.id);
  assertCanAccess(req.user, cls);
  res.json(cls);
}

// Danh sách bản ghi đăng ký của lớp, phục vụ màn nhập điểm.
export async function listClassEnrollments(req, res) {
  const cls = await findClass(req.params.id);
  assertCanAccess(req.user, cls);
  const items = await Enrollment.find({ class_id: cls._id }).sort({ "student_snapshot.student_code": 1 }).lean();
  res.json({ items });
}

export async function createClass(req, res) {
  const body = req.body;
  const [course, program, lecturer] = await Promise.all([
    Course.findById(body.course_id).lean(),
    Program.findOne({ program_id: body.program_id }).lean(),
    Lecturer.exists({ lecturer_id: body.lecturer_id }),
  ]);
  if (!course) throw new AppError(404, "Không tìm thấy học phần");
  if (!program) throw new AppError(404, "Không tìm thấy chương trình đào tạo");
  if (!lecturer) throw new AppError(404, "Không tìm thấy giảng viên");

  const _id = await nextId(Class, "cls_", 5);
  const seq = Number(_id.slice(4));
  const cls = await Class.create({
    _id,
    class_code: `${course.course_code.replace(/\s/g, "")}-${body.class_admin}-${body.semester.replace("-", "")}-L${seq}`,
    course_id: course._id,
    // Extended Reference từ courses và programs.
    course_code: course.course_code,
    course_name: course.course_name,
    knowledge_block: course.knowledge_block,
    program_id: program.program_id,
    program_name: program.program_name,
    language: program.language,
    major_code: program.major_code,
    major: program.major_name,
    cohort: body.cohort,
    class_group: body.class_group,
    class_admin: body.class_admin,
    lecturer_id: body.lecturer_id,
    semester: body.semester,
    max_students: body.max_students,
    enrolled_count: 0,
    is_locked: false,
    created_at: new Date().toISOString(),
  });
  res.status(201).json(cls);
}

// Admin và giảng viên phụ trách được khóa sổ; chỉ Admin được mở khóa.
export async function lockClass(req, res) {
  const cls = await findClass(req.params.id);
  assertCanAccess(req.user, cls);
  cls.is_locked = true;
  await cls.save();
  res.json(cls);
}

export async function unlockClass(req, res) {
  const cls = await findClass(req.params.id);
  cls.is_locked = false;
  await cls.save();
  res.json(cls);
}
