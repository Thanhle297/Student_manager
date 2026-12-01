import type { Role } from "../types";

/** Tất cả logic "vai trò nào được vào đâu" nằm ở đây. Quyền thật do backend kiểm tra. */
export interface NavItem {
  to: string;
  label: string;
  roles: Role[];
  end?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Tổng quan", roles: ["ADMIN", "LECTURER", "STUDENT"], end: true },
  { to: "/transcript/me", label: "Bảng điểm", roles: ["STUDENT"] },
  { to: "/students", label: "Sinh viên", roles: ["ADMIN", "LECTURER"] },
  { to: "/courses", label: "Học phần", roles: ["ADMIN", "LECTURER"] },
  { to: "/classes", label: "Lớp học phần", roles: ["ADMIN", "LECTURER"] },
  { to: "/warnings", label: "Cảnh báo học vụ", roles: ["ADMIN"] },
  { to: "/accounts", label: "Tài khoản", roles: ["ADMIN"] },
];

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Quản trị viên",
  LECTURER: "Giảng viên",
  STUDENT: "Sinh viên",
};

export const navFor = (role: Role) => NAV_ITEMS.filter((i) => i.roles.includes(role));
