import mongoose from "mongoose";

const warningSchema = new mongoose.Schema(
  {
    _id: String,
    student_id: { type: String, required: true },
    student_code: String,
    full_name: String,
    faculty: String,
    program_name: String,
    language: String,
    major_code: String,
    major: String,
    cohort: String,
    class_admin: String,
    year_level: mongoose.Schema.Types.Mixed,
    semester: String,
    semester_gpa_4: Number,
    cumulative_gpa_4: Number,
    failed_f_credits_accumulated: Number,
    failed_courses_in_semester: Number,
    warning_level: { type: Number, enum: [1, 2] },
    reasons: [String],
    created_at: Date,
  },
  { collection: "warnings", versionKey: false }
);

export const Warning = mongoose.model("Warning", warningSchema);
