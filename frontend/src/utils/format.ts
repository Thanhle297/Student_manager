const dateFmt = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" });
const dateTimeFmt = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

export const formatDate = (iso?: string) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? dateFmt.format(d) : "–";
};
export const formatDateTime = (iso?: string) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? dateTimeFmt.format(d) : "–";
};
export const formatScore = (n?: number | null, digits = 1) =>
  typeof n === "number" ? n.toLocaleString("vi-VN", { minimumFractionDigits: digits, maximumFractionDigits: digits }) : "–";
export const formatInt = (n: number) => n.toLocaleString("vi-VN");

/** Nhãn thành phần điểm; học phần lạ thì hiện nguyên mã type. */
export const COMPONENT_LABEL: Record<string, string> = {
  attendance: "Chuyên cần",
  midterm: "Kiểm tra bộ phận",
  final: "Thi kết thúc",
};
export const componentLabel = (type: string) => COMPONENT_LABEL[type] ?? type;

export const COURSE_TYPE_LABEL = { COMPULSORY: "Bắt buộc", ELECTIVE: "Tự chọn", CONDITIONAL: "Điều kiện" } as const;
