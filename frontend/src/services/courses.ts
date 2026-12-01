import { api, cleanParams } from "./api";
import type { Course, Paginated } from "../types";

export interface CourseFilters {
  q?: string;
  knowledge_block?: string;
  course_type?: string;
  is_active?: string;
  page?: number;
  limit?: number;
}

export type CoursePayload = Omit<Course, "_id" | "is_active">;

export const listCourses = (f: CourseFilters) =>
  api.get<Paginated<Course>>("/courses", { params: cleanParams({ ...f }) }).then((r) => r.data);
export const getCourse = (id: string) => api.get<Course>(`/courses/${id}`).then((r) => r.data);
export const createCourse = (p: CoursePayload) => api.post<Course>("/courses", p).then((r) => r.data);
export const updateCourse = (id: string, p: Partial<CoursePayload>) => api.put<Course>(`/courses/${id}`, p).then((r) => r.data);
export const deleteCourse = (id: string) => api.delete(`/courses/${id}`).then((r) => r.data);
