import { api, cleanParams } from "./api";
import type { CourseSummary, FacultySummary, GradeBucket, Paginated, TopStudent, WarningRow } from "../types";

export interface ScopeFilters {
  semester?: string;
  faculty?: string;
}
export interface WarningFilters {
  semester?: string;
  warning_level?: string;
  faculty?: string;
  cohort?: string;
  page?: number;
  limit?: number;
}

export const facultySummary = (f: ScopeFilters) =>
  api.get<FacultySummary[]>("/analytics/faculty-summary", { params: cleanParams({ ...f }) }).then((r) => r.data);
export const courseSummary = (f: ScopeFilters) =>
  api.get<CourseSummary[]>("/analytics/course-summary", { params: cleanParams({ ...f }) }).then((r) => r.data);
export const gradeDistribution = (f: ScopeFilters) =>
  api.get<GradeBucket[]>("/analytics/grade-distribution", { params: cleanParams({ ...f }) }).then((r) => r.data);
export const topStudents = (f: { faculty?: string; cohort?: string; limit?: number }) =>
  api.get<TopStudent[]>("/analytics/top-students", { params: cleanParams({ ...f }) }).then((r) => r.data);
export const listWarnings = (f: WarningFilters) =>
  api.get<Paginated<WarningRow>>("/analytics/warnings", { params: cleanParams({ ...f }) }).then((r) => r.data);

/** Tải file Excel dưới dạng blob rồi kích hoạt tải xuống. */
export async function exportWarnings(f: Omit<WarningFilters, "page" | "limit">) {
  const res = await api.get<Blob>("/analytics/warnings/export", { params: cleanParams({ ...f }), responseType: "blob" });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = `canh_bao_hoc_vu${f.semester ? `_${f.semester}` : ""}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
