import { api, cleanParams } from "./api";
import type { ClassGroup, ClassItem, Enrollment, Paginated } from "../types";

export interface ClassFilters {
  semester?: string;
  is_locked?: string;
  page?: number;
  limit?: number;
}

export interface ClassPayload {
  course_id: string;
  program_id: string;
  lecturer_id: string;
  semester: string;
  max_students: number;
  cohort: string;
  class_group: ClassGroup;
  class_admin: string;
}

export const listClasses = (f: ClassFilters) =>
  api.get<Paginated<ClassItem>>("/classes", { params: cleanParams({ ...f }) }).then((r) => r.data);
export const getClass = (id: string) => api.get<ClassItem>(`/classes/${id}`).then((r) => r.data);
export const createClass = (p: ClassPayload) => api.post<ClassItem>("/classes", p).then((r) => r.data);
export const lockClass = (id: string) => api.patch<ClassItem>(`/classes/${id}/lock`).then((r) => r.data);
export const unlockClass = (id: string) => api.patch<ClassItem>(`/classes/${id}/unlock`).then((r) => r.data);
export const listClassEnrollments = (id: string) =>
  api.get<{ items: Enrollment[] }>(`/classes/${id}/enrollments`).then((r) => r.data.items);
