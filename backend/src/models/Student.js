import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    _id: String,
    student_code: { type: String, required: true, unique: true },
    full_name: { type: String, required: true },
    name: { last_name: String, middle_name: String, first_name: String },
    dob: Date,
    gender: String,
    faculty: String,
    program_id: String,
    program_name: String,
    language: String,
    major_code: String,
    major: String,
    cohort: String,
    class_group: String,
    class_admin: String,
    year_level: mongoose.Schema.Types.Mixed, // số 1–4 hoặc chuỗi "Đã tốt nghiệp"
    status: { type: String, enum: ["ACTIVE", "GRADUATED"] },
    graduated_on_time: { type: Boolean, default: null },
    contact: { email: String, phone: String, address: String },
    academic_summary: {
      cumulative_gpa_4: Number,
      cumulative_gpa_10: Number,
      credits_earned: Number,
      required_credits: Number,
      warning_level: Number,
    },
    created_at: Date,
    updated_at: Date,
    is_deleted: { type: Boolean, default: false }, // xóa mềm
    deleted_at: Date,
  },
  { collection: "students", versionKey: false }
);

studentSchema.index({ faculty: 1, cohort: 1, status: 1 });
studentSchema.index({ full_name: "text", student_code: "text" });

export const Student = mongoose.model("Student", studentSchema);
