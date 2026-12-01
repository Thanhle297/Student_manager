import { api, cleanParams } from "./api";
import type { ClassGroup, Paginated, Student } from "../types";

export interface StudentFilters {
  q?: string;
  faculty?: string;
  cohort?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface StudentPayload {
  student_code?: string;
  full_name: string;
  dob: string;
  gender: string;
  faculty: string;
  program_id?: string;
  cohort: string;
  class_group: ClassGroup;
  class_admin: string;
  status?: "ACTIVE" | "GRADUATED";
  contact?: { email?: string; phone?: string; address?: string };
}

export const listStudents = (f: StudentFilters) =>
  api.get<Paginated<Student>>("/students", { params: cleanParams({ ...f }) }).then((r) => r.data);
export const getStudent = (id: string) => api.get<Student>(`/students/${id}`).then((r) => r.data);
export const createStudent = (p: StudentPayload) => api.post<Student>("/students", p).then((r) => r.data);
export const updateStudent = (id: string, p: Partial<StudentPayload>) => api.put<Student>(`/students/${id}`, p).then((r) => r.data);
export const deleteStudent = (id: string) => api.delete(`/students/${id}`).then((r) => r.data);
