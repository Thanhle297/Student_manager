import type { ResultStatus } from "../types";

export const STATUS_LABEL: Record<ResultStatus, string> = {
  PASSED: "Đạt",
  FAILED: "Trượt",
  BANNED: "Cấm thi",
};
export const STATUS_TONE = { PASSED: "pass", FAILED: "fail", BANNED: "warn" } as const;

/** F là mực đỏ, còn lại mực xanh: giống cách giáo viên chấm. */
export const gradeColor = (letter: string) => (letter === "F" ? "text-redink border-redink" : "text-bluink border-bluink/70");

export const GRADE_ORDER = ["A", "B+", "B", "C+", "C", "D+", "D", "F"];
