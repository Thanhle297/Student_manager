import { api } from "./api";
import type { LoginResponse } from "../types";

export const login = (username: string, password: string) =>
  api.post<LoginResponse>("/auth/login", { username, password }).then((r) => r.data);

export const changePassword = (old_password: string, new_password: string) =>
  api.post<{ message: string }>("/auth/change-password", { old_password, new_password }).then((r) => r.data);
