import mongoose from "mongoose";

const classSchema = new mongoose.Schema(
  {
    _id: String,
    class_code: { type: String, required: true },
    course_id: String,
    course_code: String,
    course_name: String,
    knowledge_block: String,
    cohort: String,
    class_group: String,
    class_admin: String,
    program_id: String,
    program_name: String,
    language: String,
    major_code: String,
    major: String,
    lecturer_id: String,
    semester: String,
    max_students: Number,
    enrolled_count: Number,
    is_locked: { type: Boolean, default: false },
    created_at: Date,
  },
  { collection: "classes", versionKey: false }
);

export const Class = mongoose.model("Class", classSchema);
