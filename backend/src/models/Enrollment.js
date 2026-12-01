import mongoose from "mongoose";

const enrollmentSchema = new mongoose.Schema(
  {
    _id: String,
    student_id: { type: String, required: true },
    student_snapshot: {
      student_code: String,
      full_name: String,
      faculty: String,
      program_name: String,
      language: String,
      major_code: String,
      major: String,
      cohort: String,
      class_admin: String,
    },
    course_id: { type: String, required: true },
    course_snapshot: {
      course_code: String,
      course_name: String,
      credits: Number,
      knowledge_block: String,
      is_counted_in_gpa: Boolean,
    },
    class_id: String,
    semester: String,
    attempt: Number,
    is_exam_banned: Boolean,
    grade_components: [
      {
        _id: false,
        type: { type: String },
        score: { type: Number, min: 0, max: 10 },
        weight: Number,
      },
    ],
    final_score_10: Number,
    final_score_4: Number,
    letter_grade: String,
    result_status: { type: String, enum: ["PASSED", "FAILED", "BANNED"] },
    graded_by: String,
    updated_at: Date,
  },
  { collection: "enrollments", versionKey: false }
);

enrollmentSchema.index({ student_id: 1, semester: 1, course_id: 1, attempt: 1 }, { unique: true });
enrollmentSchema.index({ semester: 1, result_status: 1, final_score_10: -1 });
enrollmentSchema.index({ "student_snapshot.faculty": 1, semester: 1 });

export const Enrollment = mongoose.model("Enrollment", enrollmentSchema);
