import mongoose from "mongoose";

// Chạy fn(session) trong transaction. MongoDB đơn lẻ (không phải replica set) không hỗ trợ
// transaction: khi đó chạy lại fn không có session và cảnh báo trong log.
export async function runInTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    if (err.codeName === "IllegalOperation" && /replica set/i.test(err.message)) {
      console.warn("MongoDB không phải replica set: chạy không có transaction (mất tính nguyên tử).");
      return fn(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
