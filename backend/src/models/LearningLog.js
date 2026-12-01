import mongoose from "mongoose";

const learningLogSchema = new mongoose.Schema(
  {
    _id: String,
    student_id: { type: String, required: true },
    class_id: String,
    semester: String,
    event_type: {
      type: String,
      enum: ["ATTENDANCE_RECORDED", "ASSIGNMENT_SUBMITTED", "MATERIAL_VIEWED", "GRADE_UPDATED"],
      required: true,
    },
    metadata: mongoose.Schema.Types.Mixed,
    timestamp: Date,
  },
  { collection: "learning_logs", versionKey: false }
);

// Index TTL trên timestamp do gendata/create_indexes.py quản lý (timestamp là kiểu Date).
learningLogSchema.index({ student_id: 1, timestamp: -1 });

export const LearningLog = mongoose.model("LearningLog", learningLogSchema);
