import { Student } from "../models/Student.js";
import { Class } from "../models/Class.js";
import { Course } from "../models/Course.js";
import { Program } from "../models/Program.js";

const byText = (a, b) => String(a).localeCompare(String(b), "vi");

// Danh mục cho các ô lọc và biểu mẫu ở frontend.
export async function options(_req, res) {
  const [faculties, cohorts, classGroups, semesters, knowledgeBlocks, programs] = await Promise.all([
    Student.distinct("faculty"),
    Student.distinct("cohort"),
    Student.distinct("class_group"),
    Class.distinct("semester"),
    Course.distinct("knowledge_block"),
    Program.find().select("program_id program_name major_code language -_id").lean(),
  ]);
  res.json({
    faculties: faculties.filter(Boolean).sort(byText),
    cohorts: cohorts.filter(Boolean).sort(byText),
    class_groups: classGroups.filter(Boolean).sort(byText),
    semesters: semesters.filter(Boolean).sort().reverse(),
    knowledge_blocks: knowledgeBlocks.filter(Boolean).sort(byText),
    programs,
  });
}
