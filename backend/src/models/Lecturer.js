import mongoose from "mongoose";

// lecturers dùng ObjectId mặc định, định danh nghiệp vụ là lecturer_id (lec_0001).
const lecturerSchema = new mongoose.Schema(
  {
    lecturer_id: { type: String, required: true, unique: true },
    lecturer_code: { type: String, required: true, unique: true },
    full_name: { type: String, required: true },
    name: { last_name: String, middle_name: String, first_name: String },
    gender: String,
    academic_title: String,
    faculty: String,
    email: { type: String, unique: true },
  },
  { collection: "lecturers", versionKey: false }
);

export const Lecturer = mongoose.model("Lecturer", lecturerSchema);
