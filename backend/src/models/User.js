import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    _id: String,
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    password_hash: { type: String, required: true },
    role: { type: String, enum: ["ADMIN", "LECTURER", "STUDENT"], required: true },
    linked_profile_id: { type: String, default: null },
    is_active: { type: Boolean, default: true },
    created_at: Date,
  },
  { collection: "users", versionKey: false }
);

export const User = mongoose.model("User", userSchema);
