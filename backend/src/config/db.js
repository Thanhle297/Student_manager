import mongoose from "mongoose";
import { env } from "./env.js";

// Index đã được tạo sẵn bằng gendata/create_indexes.py nên tắt autoIndex.
mongoose.set("autoIndex", false);

export async function connectDB() {
  await mongoose.connect(env.mongoUri);
  console.log(`MongoDB đã kết nối: ${mongoose.connection.name}`);
}
