// Quy tắc tính điểm theo Quy chế đào tạo (báo cáo mục 1.5, bảng 1.3).

const GRADE_SCALE = [
  { min: 8.5, letter: "A", point4: 4.0 },
  { min: 7.8, letter: "B+", point4: 3.5 },
  { min: 7.0, letter: "B", point4: 3.0 },
  { min: 6.3, letter: "C+", point4: 2.5 },
  { min: 5.5, letter: "C", point4: 2.0 },
  { min: 4.8, letter: "D+", point4: 1.5 },
  { min: 4.0, letter: "D", point4: 1.0 },
  { min: 0, letter: "F", point4: 0.0 },
];

const round1 = (n) => Math.round((n + Number.EPSILON) * 10) / 10;

export function convertScale(score10) {
  const row = GRADE_SCALE.find((r) => score10 >= r.min);
  return { letter_grade: row.letter, final_score_4: row.point4 };
}

// Tổng trọng số của grading_policy phải bằng 1.0 (sai số 0.001).
export function isValidWeights(components) {
  const sum = components.reduce((acc, c) => acc + c.weight, 0);
  return Math.abs(sum - 1.0) <= 0.001;
}

/**
 * components: [{ type, score, weight }]
 * rules: course.exam_eligibility_rules { min_attendance, min_midterm, min_passing_score_10 }
 */
export function evaluateGrades(components, rules) {
  const scoreOf = (type) => components.find((c) => c.type === type)?.score ?? 0;
  const banned =
    scoreOf("attendance") < (rules?.min_attendance ?? 5.0) ||
    scoreOf("midterm") < (rules?.min_midterm ?? 3.0);

  if (banned) {
    return {
      is_exam_banned: true,
      final_score_10: 0,
      final_score_4: 0,
      letter_grade: "F",
      result_status: "BANNED",
    };
  }

  const final_score_10 = round1(components.reduce((acc, c) => acc + c.score * c.weight, 0));
  const passMark = rules?.min_passing_score_10 ?? 4.0;
  return {
    is_exam_banned: false,
    final_score_10,
    ...convertScale(final_score_10),
    result_status: final_score_10 >= passMark ? "PASSED" : "FAILED",
  };
}
