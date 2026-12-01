import { z } from "zod";
import { Enrollment } from "../models/Enrollment.js";
import { Student } from "../models/Student.js";
import { Class } from "../models/Class.js";
import { Course } from "../models/Course.js";
import { LearningLog } from "../models/LearningLog.js";
import { AppError } from "../utils/AppError.js";
import { nextId } from "../utils/ids.js";
import { runInTransaction } from "../utils/transaction.js";
import { lecturerClassIds } from "../services/access.js";
import { evaluateGrades, isValidWeights } from "../services/grading.js";
import { calcGpa, latestAttempts } from "../services/gpa.js";

export const updateGradesSchema = z.object({
  grade_components: z
    .array(
      z.object({
        type: z.string().min(1),
        score: z.number().min(0, "Điểm không được âm").max(10, "Điểm không được lớn hơn 10"),
      })
    )
    .min(1),
});

// GET /api/enrollments/student/:code — bảng điểm theo học kỳ.
export async function getStudentTranscript(req, res) {
  const student = await Student.findOne({
    student_code: req.params.code,
    is_deleted: { $ne: true },
  }).lean();
  if (!student) throw new AppError(404, "Không tìm thấy sinh viên");

  const { role, profileId } = req.user;
  if (role === "STUDENT" && student._id !== profileId) {
    throw new AppError(403, "Bạn chỉ được xem bảng điểm cá nhân");
  }

  const filter = { student_id: student._id };
  if (role === "LECTURER") filter.class_id = { $in: await lecturerClassIds(profileId) };

  const enrollments = await Enrollment.find(filter)
    .sort({ semester: 1, "course_snapshot.course_code": 1 })
    .lean();
  if (role === "LECTURER" && enrollments.length === 0) {
    throw new AppError(403, "Sinh viên không thuộc lớp bạn giảng dạy");
  }

  const bySemester = new Map();
  for (const e of enrollments) {
    if (!bySemester.has(e.semester)) bySemester.set(e.semester, []);
    bySemester.get(e.semester).push(e);
  }
  const semesters = [...bySemester].map(([semester, courses]) => ({
    semester,
    gpa: calcGpa(courses),
    courses,
  }));

  const result = {
    student: {
      _id: student._id,
      student_code: student.student_code,
      full_name: student.full_name,
      faculty: student.faculty,
      cohort: student.cohort,
      class_admin: student.class_admin,
    },
    semesters,
  };
  // Giảng viên chỉ thấy các lớp mình dạy nên không đưa GPA tích lũy toàn khóa.
  if (role !== "LECTURER") {
    result.student.academic_summary = student.academic_summary;
    result.cumulative = calcGpa(latestAttempts(enrollments));
  }
  res.json(result);
}

// PATCH /api/enrollments/:id/grades — nhập/cập nhật điểm thành phần.
export async function updateGrades(req, res) {
  const enrollment = await Enrollment.findById(req.params.id).lean();
  if (!enrollment) throw new AppError(404, "Không tìm thấy bản ghi đăng ký học phần");

  const [cls, course] = await Promise.all([
    Class.findById(enrollment.class_id).lean(),
    Course.findById(enrollment.course_id).lean(),
  ]);
  if (!cls) throw new AppError(404, "Không tìm thấy lớp học phần");
  if (!course) throw new AppError(404, "Không tìm thấy học phần");

  if (req.user.role === "LECTURER" && cls.lecturer_id !== req.user.profileId) {
    throw new AppError(403, "Lớp học phần không do bạn phụ trách");
  }
  if (cls.is_locked) {
    throw new AppError(403, "Lớp đã khóa sổ điểm, cần Admin mở khóa trước khi sửa");
  }
  if (!isValidWeights(course.grading_policy)) {
    throw new AppError(422, "Tổng trọng số điểm thành phần của học phần khác 1.0");
  }

  // Trọng số luôn lấy từ grading_policy của học phần, không nhận từ client.
  const incoming = new Map();
  for (const c of req.body.grade_components) {
    if (incoming.has(c.type)) throw new AppError(400, `Thành phần điểm "${c.type}" bị lặp`);
    if (!course.grading_policy.some((p) => p.type === c.type)) {
      throw new AppError(400, `Học phần không có thành phần điểm "${c.type}"`);
    }
    incoming.set(c.type, c.score);
  }
  const existing = new Map((enrollment.grade_components ?? []).map((c) => [c.type, c.score]));
  const grade_components = course.grading_policy.map((p) => ({
    type: p.type,
    score: incoming.get(p.type) ?? existing.get(p.type) ?? 0,
    weight: p.weight,
  }));

  const result = evaluateGrades(grade_components, course.exam_eligibility_rules);
  const now = new Date().toISOString();

  await runInTransaction(async (session) => {
    const opt = { session: session ?? undefined };

    await Enrollment.updateOne(
      { _id: enrollment._id },
      {
        $set: {
          grade_components,
          ...result,
          graded_by: req.user.profileId ?? enrollment.graded_by,
          updated_at: now,
        },
      },
      opt
    );

    await LearningLog.create(
      [
        {
          _id: await nextId(LearningLog, "log_", 7, session),
          student_id: enrollment.student_id,
          class_id: enrollment.class_id,
          semester: enrollment.semester,
          event_type: "GRADE_UPDATED",
          metadata: {
            course_code: enrollment.course_snapshot?.course_code,
            knowledge_block: enrollment.course_snapshot?.knowledge_block,
            major_code: enrollment.student_snapshot?.major_code,
            language: enrollment.student_snapshot?.language,
            class_admin: enrollment.student_snapshot?.class_admin,
            previous_final_score_10: enrollment.final_score_10,
            final_score_10: result.final_score_10,
            letter_grade: result.letter_grade,
            result_status: result.result_status,
            actor_id: req.user.id,
            actor_role: req.user.role,
          },
          timestamp: now,
        },
      ],
      opt
    );

    // Cập nhật academic_summary: GPA tính lại từ bảng điểm, tín chỉ tích lũy cộng/trừ theo thay đổi.
    const student = await Student.findById(enrollment.student_id, null, opt).lean();
    if (!student) return;
    const all = await Enrollment.find({ student_id: enrollment.student_id }, null, opt).lean();
    const gpa = calcGpa(latestAttempts(all));
    const credits = enrollment.course_snapshot?.credits ?? 0;
    const delta =
      ((result.result_status === "PASSED") - (enrollment.result_status === "PASSED")) * credits;
    const summary = student.academic_summary ?? {};

    await Student.updateOne(
      { _id: student._id },
      {
        $set: {
          "academic_summary.cumulative_gpa_4": gpa.gpa_4,
          "academic_summary.cumulative_gpa_10": gpa.gpa_10,
          "academic_summary.credits_earned": Math.max(0, (summary.credits_earned ?? 0) + delta),
          updated_at: now,
        },
      },
      opt
    );
  });

  res.json(await Enrollment.findById(enrollment._id).lean());
}
