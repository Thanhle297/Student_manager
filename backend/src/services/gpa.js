const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Mỗi học phần chỉ lấy lần học (attempt) cao nhất.
export function latestAttempts(enrollments) {
  const byCourse = new Map();
  for (const e of enrollments) {
    const cur = byCourse.get(e.course_id);
    if (!cur || e.attempt > cur.attempt) byCourse.set(e.course_id, e);
  }
  return [...byCourse.values()];
}

// GPA có trọng số tín chỉ, chỉ tính học phần is_counted_in_gpa.
export function calcGpa(enrollments) {
  const counted = enrollments.filter((e) => e.course_snapshot?.is_counted_in_gpa);
  const credits = counted.reduce((s, e) => s + e.course_snapshot.credits, 0);
  if (!credits) return { gpa_4: 0, gpa_10: 0, credits_counted: 0 };
  const w4 = counted.reduce((s, e) => s + e.final_score_4 * e.course_snapshot.credits, 0);
  const w10 = counted.reduce((s, e) => s + e.final_score_10 * e.course_snapshot.credits, 0);
  return { gpa_4: round2(w4 / credits), gpa_10: round2(w10 / credits), credits_counted: credits };
}
