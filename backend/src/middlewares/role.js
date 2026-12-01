import { AppError } from "../utils/AppError.js";

export const roleMiddleware =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, "Bạn không có quyền thực hiện thao tác này");
    }
    next();
  };
