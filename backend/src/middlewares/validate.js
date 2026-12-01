import { AppError } from "../utils/AppError.js";

// source = "body": kết quả ghi đè req.body. source = "query": kết quả nằm ở req.validQuery
// (req.query của Express 5 là getter chỉ đọc).
export const validate =
  (schema, source = "body") =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      throw new AppError(400, "Dữ liệu không hợp lệ", details);
    }
    if (source === "body") req.body = result.data;
    else req.validQuery = result.data;
    next();
  };
