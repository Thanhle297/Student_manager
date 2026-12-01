import mongoose from "mongoose";

// programs dùng ObjectId mặc định, định danh nghiệp vụ là program_id.
const programSchema = new mongoose.Schema(
  {
    program_id: { type: String, required: true, unique: true },
    major_code: String,
    major_name: String,
    program_name: String,
    track: String,
    language: String,
    required_credits: Number,
    program_suffix: String,
    faculty: String,
    group: String,
    teacher_ed: Boolean,
    class_group: String,
    course_prefix: String,
    weight: Number,
    cohort_size: Number,
    excluded_languages: [String],
    source_file: String,
    degree: String,
  },
  { collection: "programs", versionKey: false }
);

export const Program = mongoose.model("Program", programSchema);
