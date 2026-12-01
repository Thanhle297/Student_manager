import mongoose from "mongoose";
import { AppError } from "../utils/AppError.js";

export function notFound(req, _res, next) {
  next(new AppError(404, `Không tìm thấy ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message, details: err.details });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "Dữ liệu bị trùng", details: err.keyValue });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return res.status(400).json({ message: "Dữ liệu không hợp lệ", details });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: `Giá trị không hợp lệ cho trường ${err.path}` });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "JSON không hợp lệ" });
  }
  console.error(err);
  res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
}
