import { z } from "zod";
import ExcelJS from "exceljs";
import { Enrollment } from "../models/Enrollment.js";
import { Student } from "../models/Student.js";
import { Warning } from "../models/Warning.js";
import { lecturerClassIds, lecturerStudentIds } from "../services/access.js";
import { paginationShape, skipOf, pageResult } from "../utils/pagination.js";

const count = (cond) => ({ $sum: { $cond: [cond, 1, 0] } });
const statusIs = (s) => ({ $eq: ["$result_status", s] });
const passRate = {
  $round: [{ $multiply: [{ $divide: ["$passed", "$total"] }, 100] }, 1],
};
const GRADE_ORDER = ["A", "B+", "B", "C+", "C", "D+", "D", "F"];

export const summaryQuery = z.object({
  semester: z.string().optional(),
  faculty: z.string().optional(),
});

export const gradeDistributionQuery = summaryQuery.extend({
  course_code: z.string().optional(),
});

export const topStudentsQuery = z.object({
  faculty: z.string().optional(),
  cohort: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const warningsQuery = z.object({
  semester: z.string().optional(),
  warning_level: z.coerce.number().int().min(1).max(2).optional(),
  faculty: z.string().optional(),
  cohort: z.string().optional(),
  ...paginationShape,
});

// Bộ lọc $match cho enrollments; giảng viên chỉ thống kê trong phạm vi lớp mình dạy.
async function enrollmentMatch(req, { semester, faculty, course_code } = {}) {
  const match = {};
  if (semester) match.semester = semester;
  if (faculty) match["student_snapshot.faculty"] = faculty;
  if (course_code) match["course_snapshot.course_code"] = course_code;
  if (req.user.role === "LECTURER") {
    match.class_id = { $in: await lecturerClassIds(req.user.profileId) };
  }
  return match;
}

// Tỷ lệ Đạt/Trượt/Cấm thi và điểm trung bình theo khoa và học kỳ.
export async function facultySummary(req, res) {
  const match = await enrollmentMatch(req, req.validQuery);
  const rows = await Enrollment.aggregate([
    { $match: match },
    {
      $group: {
        _id: { faculty: "$student_snapshot.faculty", semester: "$semester" },
        total: { $sum: 1 },
        passed: count(statusIs("PASSED")),
        failed: count(statusIs("FAILED")),
        banned: count(statusIs("BANNED")),
        avg_score_10: { $avg: "$final_score_10" },
      },
    },
    {
      $project: {
        _id: 0,
        faculty: "$_id.faculty",
        semester: "$_id.semester",
        total: 1,
        passed: 1,
        failed: 1,
        banned: 1,
        pass_rate: passRate,
        avg_score_10: { $round: ["$avg_score_10", 2] },
      },
    },
    { $sort: { semester: 1, faculty: 1 } },
  ]);
  res.json(rows);
}

// Tỷ lệ Đạt/Trượt và điểm trung bình theo học phần.
export async function courseSummary(req, res) {
  const match = await enrollmentMatch(req, req.validQuery);
  const rows = await Enrollment.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          course_code: "$course_snapshot.course_code",
          course_name: "$course_snapshot.course_name",
          semester: "$semester",
        },
        total: { $sum: 1 },
        passed: count(statusIs("PASSED")),
        failed: count(statusIs("FAILED")),
        banned: count(statusIs("BANNED")),
        avg_score_10: { $avg: "$final_score_10" },
      },
    },
    {
      $project: {
        _id: 0,
        course_code: "$_id.course_code",
        course_name: "$_id.course_name",
        semester: "$_id.semester",
        total: 1,
        passed: 1,
        failed: 1,
        banned: 1,
        pass_rate: passRate,
        avg_score_10: { $round: ["$avg_score_10", 2] },
      },
    },
    { $sort: { semester: 1, course_code: 1 } },
  ]);
  res.json(rows);
}

// Phân bố điểm chữ.
export async function gradeDistribution(req, res) {
  const match = await enrollmentMatch(req, req.validQuery);
  const rows = await Enrollment.aggregate([
    { $match: match },
    { $group: { _id: "$letter_grade", count: { $sum: 1 } } },
    { $project: { _id: 0, letter_grade: "$_id", count: 1 } },
  ]);
  rows.sort((a, b) => GRADE_ORDER.indexOf(a.letter_grade) - GRADE_ORDER.indexOf(b.letter_grade));
  res.json(rows);
}

// Xếp hạng sinh viên theo GPA tích lũy hệ 4.
export async function topStudents(req, res) {
  const { faculty, cohort, limit } = req.validQuery;
  const filter = { is_deleted: { $ne: true } };
  if (faculty) filter.faculty = faculty;
  if (cohort) filter.cohort = cohort;
  if (req.user.role === "LECTURER") {
    filter._id = { $in: await lecturerStudentIds(req.user.profileId) };
  }
  const items = await Student.find(filter)
    .sort({ "academic_summary.cumulative_gpa_4": -1, "academic_summary.credits_earned": -1 })
    .limit(limit)
    .select("student_code full_name faculty cohort class_admin academic_summary")
    .lean();
  res.json(items.map((s, i) => ({ rank: i + 1, ...s })));
}

function warningFilter({ semester, warning_level, faculty, cohort }) {
  const filter = {};
  if (semester) filter.semester = semester;
  if (warning_level) filter.warning_level = warning_level;
  if (faculty) filter.faculty = faculty;
  if (cohort) filter.cohort = cohort;
  return filter;
}

const warningSort = { semester: -1, warning_level: -1, cumulative_gpa_4: 1 };

export async function listWarnings(req, res) {
  const { page, limit, ...rest } = req.validQuery;
  const filter = warningFilter(rest);
  const [items, total] = await Promise.all([
    Warning.find(filter).sort(warningSort).skip(skipOf({ page, limit })).limit(limit).lean(),
    Warning.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, { page, limit }));
}

export async function exportWarnings(req, res) {
  const { page, limit, ...rest } = req.validQuery;
  const rows = await Warning.find(warningFilter(rest)).sort(warningSort).lean();

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Cảnh báo học vụ");
  sheet.columns = [
    { header: "Mã SV", key: "student_code", width: 14 },
    { header: "Họ tên", key: "full_name", width: 26 },
    { header: "Khoa", key: "faculty", width: 22 },
    { header: "Khóa", key: "cohort", width: 8 },
    { header: "Lớp", key: "class_admin", width: 10 },
    { header: "Học kỳ", key: "semester", width: 10 },
    { header: "GPA học kỳ (hệ 4)", key: "semester_gpa_4", width: 18 },
    { header: "GPA tích lũy (hệ 4)", key: "cumulative_gpa_4", width: 19 },
    { header: "Tín chỉ F tồn đọng", key: "failed_f_credits_accumulated", width: 19 },
    { header: "Mức cảnh báo", key: "warning_level", width: 14 },
    { header: "Lý do", key: "reasons", width: 60 },
  ];
  sheet.getRow(1).font = { bold: true };
  for (const r of rows) sheet.addRow({ ...r, reasons: (r.reasons ?? []).join("; ") });

  const suffix = rest.semester ? `_${rest.semester}` : "";
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader("Content-Disposition", `attachment; filename="canh_bao_hoc_vu${suffix}.xlsx"`);
  await workbook.xlsx.write(res);
  res.end();
}
