import { api } from "./api";
import type { Enrollment, Transcript } from "../types";

export const getTranscript = (code: string) =>
  api.get<Transcript>(`/enrollments/student/${encodeURIComponent(code)}`).then((r) => r.data);

export const updateGrades = (id: string, grade_components: { type: string; score: number }[]) =>
  api.patch<Enrollment>(`/enrollments/${id}/grades`, { grade_components }).then((r) => r.data);
