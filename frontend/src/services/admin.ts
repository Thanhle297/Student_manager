import { api, cleanParams } from "./api";
import type { Account, LearningLog, Paginated } from "../types";

export const listAccounts = (f: { q?: string; role?: string; page?: number; limit?: number }) =>
  api.get<Paginated<Account>>("/admin/accounts", { params: cleanParams({ ...f }) }).then((r) => r.data);

export interface LogFilters {
  student_code: string;
  event_type?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}
export const listLearningLogs = (f: LogFilters) =>
  api.get<Paginated<LearningLog>>("/admin/learning-logs", { params: cleanParams({ ...f }) }).then((r) => r.data);
