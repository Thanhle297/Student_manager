// Sinh _id dạng chuỗi có tiền tố, ví dụ nextId(Student, "stu_", 6) -> "stu_005001".
export async function nextId(Model, prefix, pad, session) {
  const last = await Model.findOne({ _id: new RegExp(`^${prefix}`) })
    .sort({ _id: -1 })
    .select("_id")
    .session(session ?? null)
    .lean();
  const n = last ? Number(last._id.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(n).padStart(pad, "0")}`;
}
