export type Role = "ADMIN" | "LECTURER" | "STUDENT";

export interface User {
  id: string;
  username: string;
  email: string;
  role: Role;
  /** Mã hồ sơ liên kết: sinh viên (stu_...) hoặc giảng viên. */
  linked_profile_id: string | null;
}

export interface LoginResponse {
  token: string;
  user: User;
}

/** Khớp utils/pagination.js của backend. */
export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

/** Khớp middlewares/errorHandler.js của backend. */
export interface ApiErrorBody {
  message: string;
  details?: { field: string; message: string }[] | Record<string, unknown>;
}

export type ClassGroup = string;
export type ResultStatus = "PASSED" | "FAILED" | "BANNED";

export interface AcademicSummary {
  cumulative_gpa_4: number;
  cumulative_gpa_10: number;
  credits_earned: number;
  required_credits: number;
  warning_level: number;
}

export interface Student {
  _id: string;
  student_code: string;
  full_name: string;
  dob: string;
  gender: string;
  faculty: string;
  program_id: string;
  program_name: string;
  language: string;
  major: string;
  cohort: string;
  class_group: ClassGroup;
  class_admin: string;
  year_level: number | string;
  status: "ACTIVE" | "GRADUATED";
  contact?: { email?: string; phone?: string; address?: string };
  academic_summary: AcademicSummary;
}

export interface GradingItem {
  type: string;
  label: string;
  weight: number;
}

export type CourseType = "COMPULSORY" | "ELECTIVE" | "CONDITIONAL";

export interface Course {
  _id: string;
  course_code: string;
  course_name: string;
  credits: number;
  knowledge_block: string;
  course_type: CourseType;
  is_counted_in_gpa: boolean;
  faculty: string;
  major_codes: string[];
  applicable_classes: string[];
  grading_policy: GradingItem[];
  exam_eligibility_rules: { min_attendance: number; min_midterm: number; min_passing_score_10: number };
  prerequisites: string[];
  is_active: boolean;
}

export interface ClassItem {
  _id: string;
  class_code: string;
  course_id: string;
  course_code: string;
  course_name: string;
  cohort: string;
  class_group: ClassGroup;
  class_admin: string;
  lecturer_id: string;
  semester: string;
  max_students: number;
  enrolled_count: number;
  is_locked: boolean;
}

export interface GradeComponent {
  type: string;
  score: number;
  weight: number;
}

export interface Enrollment {
  _id: string;
  student_id: string;
  student_snapshot: { student_code: string; full_name: string; class_admin: string };
  course_id: string;
  course_snapshot: { course_code: string; course_name: string; credits: number; is_counted_in_gpa: boolean };
  class_id: string;
  semester: string;
  attempt: number;
  grade_components: GradeComponent[];
  final_score_10: number;
  final_score_4: number;
  letter_grade: string;
  result_status: ResultStatus;
}

export interface GpaSummary {
  gpa_4: number;
  gpa_10: number;
  credits_counted: number;
}

export interface Transcript {
  student: Pick<Student, "_id" | "student_code" | "full_name" | "faculty" | "cohort" | "class_admin"> & {
    academic_summary?: AcademicSummary;
  };
  semesters: { semester: string; gpa: GpaSummary; courses: Enrollment[] }[];
  cumulative?: GpaSummary;
}

export interface WarningRow {
  _id: string;
  student_code: string;
  full_name: string;
  faculty: string;
  cohort: string;
  class_admin: string;
  semester: string;
  semester_gpa_4: number;
  cumulative_gpa_4: number;
  failed_f_credits_accumulated: number;
  warning_level: 1 | 2;
  reasons: string[];
}

export interface OutcomeCounts {
  total: number;
  passed: number;
  failed: number;
  banned: number;
  pass_rate: number;
  avg_score_10: number;
}
export interface FacultySummary extends OutcomeCounts {
  faculty: string;
  semester: string;
}
export interface CourseSummary extends OutcomeCounts {
  course_code: string;
  course_name: string;
  semester: string;
}
export interface GradeBucket {
  letter_grade: string;
  count: number;
}
export interface TopStudent {
  rank: number;
  _id: string;
  student_code: string;
  full_name: string;
  faculty: string;
  cohort: string;
  class_admin: string;
  academic_summary: AcademicSummary;
}

export interface Account {
  _id: string;
  username: string;
  email: string;
  role: Role;
  linked_profile_id: string | null;
  is_active: boolean;
}

export type LogEvent = "ATTENDANCE_RECORDED" | "ASSIGNMENT_SUBMITTED" | "MATERIAL_VIEWED" | "GRADE_UPDATED";
export interface LearningLog {
  _id: string;
  student_id: string;
  class_id?: string;
  semester?: string;
  event_type: LogEvent;
  metadata?: Record<string, unknown>;
  timestamp: string;
}

export interface Options {
  faculties: string[];
  cohorts: string[];
  class_groups: string[];
  semesters: string[];
  knowledge_blocks: string[];
  programs: { program_id: string; program_name: string; major_code: string; language: string }[];
}
