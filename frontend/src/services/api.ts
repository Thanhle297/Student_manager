import axios, { AxiosError } from "axios";
import type { ApiErrorBody } from "../types";

export const TOKEN_KEY = "sm_token";
export const USER_KEY = "sm_user";
/** Sự kiện phát ra khi token hết hạn/không hợp lệ để AuthContext đăng xuất. */
export const AUTH_EXPIRED_EVENT = "auth:expired";

// Lưu ý: JWT nằm trong localStorage nên script chèn vào trang (XSS) đọc được.
// Chấp nhận cho đồ án; muốn chặt hơn thì chuyển sang cookie httpOnly ở backend.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError<ApiErrorBody>) => {
    // 401 ở chính màn đăng nhập nghĩa là sai mật khẩu, không phải hết phiên.
    const isLogin = error.config?.url?.endsWith("/auth/login");
    if (error.response?.status === 401 && !isLogin) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

export interface ParsedError {
  status: number | null;
  message: string;
  fields: Record<string, string>;
}

/** Chuẩn hóa lỗi từ axios về một dạng: mã HTTP, thông báo, lỗi theo từng trường. */
export function parseError(error: unknown): ParsedError {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    if (!error.response) {
      return { status: null, message: "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.", fields: {} };
    }
    const { status, data } = error.response;
    const fields: Record<string, string> = {};
    if (Array.isArray(data?.details)) {
      for (const d of data.details) fields[d.field] = d.message;
    }
    const fallback = status >= 500 ? "Máy chủ gặp lỗi. Thử lại sau ít phút." : "Yêu cầu không thành công.";
    return { status, message: data?.message || fallback, fields };
  }
  return { status: null, message: "Đã xảy ra lỗi không xác định.", fields: {} };
}

/** Bỏ tham số rỗng để không gửi `?q=` lên backend (Zod phía backend coi "" là sai). */
export function cleanParams<T extends Record<string, unknown>>(params: T) {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null));
}
