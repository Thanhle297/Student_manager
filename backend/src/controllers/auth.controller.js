import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

const BCRYPT_ROUNDS = 10;
const LEGACY_SHA256 = /^[a-f0-9]{64}$/; // hash SHA-256 của dữ liệu seed cũ

export const loginSchema = z.object({
  username: z.string().min(1, "Bắt buộc nhập tên đăng nhập hoặc email"),
  password: z.string().min(1, "Bắt buộc nhập mật khẩu"),
});

export const changePasswordSchema = z.object({
  old_password: z.string().min(1, "Bắt buộc nhập mật khẩu cũ"),
  new_password: z.string().min(8, "Mật khẩu mới tối thiểu 8 ký tự"),
});

async function verifyPassword(plain, storedHash) {
  if (LEGACY_SHA256.test(storedHash)) {
    const a = Buffer.from(crypto.createHash("sha256").update(plain).digest("hex"));
    const b = Buffer.from(storedHash);
    return { ok: crypto.timingSafeEqual(a, b), legacy: true };
  }
  return { ok: await bcrypt.compare(plain, storedHash), legacy: false };
}

const signToken = (user) =>
  jwt.sign({ role: user.role, profileId: user.linked_profile_id }, env.jwtSecret, {
    subject: user._id,
    expiresIn: env.jwtExpiresIn,
  });

export async function login(req, res) {
  const { username, password } = req.body;
  const user = await User.findOne({ $or: [{ username }, { email: username }] });
  const invalid = new AppError(401, "Sai tên đăng nhập hoặc mật khẩu");
  if (!user || !user.is_active) throw invalid;

  const { ok, legacy } = await verifyPassword(password, user.password_hash);
  if (!ok) throw invalid;

  // Nâng cấp hash SHA-256 cũ lên bcrypt ngay khi đăng nhập thành công.
  if (legacy) {
    user.password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    await user.save();
  }

  res.json({
    token: signToken(user),
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      linked_profile_id: user.linked_profile_id,
    },
  });
}

export async function changePassword(req, res) {
  const { old_password, new_password } = req.body;
  const user = await User.findById(req.user.id);
  if (!user) throw new AppError(404, "Không tìm thấy tài khoản");

  const { ok } = await verifyPassword(old_password, user.password_hash);
  if (!ok) throw new AppError(400, "Mật khẩu cũ không đúng");

  user.password_hash = await bcrypt.hash(new_password, BCRYPT_ROUNDS);
  await user.save();
  res.json({ message: "Đổi mật khẩu thành công" });
}
