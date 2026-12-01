import { Class } from "../models/Class.js";
import { Enrollment } from "../models/Enrollment.js";

// Giảng viên chỉ thấy lớp mình phụ trách và sinh viên thuộc các lớp đó (bảng 3.3).
export const lecturerClassIds = (profileId) => Class.distinct("_id", { lecturer_id: profileId });

export async function lecturerStudentIds(profileId) {
  const classIds = await lecturerClassIds(profileId);
  return Enrollment.distinct("student_id", { class_id: { $in: classIds } });
}

export async function lecturerCanSeeStudent(profileId, studentId) {
  const classIds = await lecturerClassIds(profileId);
  return !!(await Enrollment.exists({ student_id: studentId, class_id: { $in: classIds } }));
}
