import mongoose from "mongoose";

const courseSchema = new mongoose.Schema(
  {
    _id: String,
    course_code: { type: String, required: true },
    course_name: { type: String, required: true },
    credits: Number,
    credits_estimated: Boolean,
    knowledge_block: String,
    course_type: { type: String, enum: ["COMPULSORY", "ELECTIVE", "CONDITIONAL"] },
    is_counted_in_gpa: Boolean,
    faculty: String,
    faculties: [String],
    major_codes: [String],
    program_ids: [String],
    applicable_classes: [String],
    recommended_semester: Number,
    elective_group: String,
    track: String,
    grading_policy: [
      { _id: false, type: { type: String }, label: String, weight: Number },
    ],
    exam_eligibility_rules: {
      min_attendance: Number,
      min_midterm: Number,
      min_passing_score_10: Number,
    },
    prerequisites: [String],
    is_active: Boolean,
    created_at: Date,
  },
  { collection: "courses", versionKey: false }
);

export const Course = mongoose.model("Course", courseSchema);
