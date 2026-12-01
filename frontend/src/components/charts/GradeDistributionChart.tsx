import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { GradeBucket } from "../../types";
import { GRADE_ORDER } from "../../utils/grade";

/** Phân bố điểm chữ; điểm F tô mực đỏ, các điểm còn lại mực xanh. */
export function GradeDistributionChart({ data }: { data: GradeBucket[] }) {
  const rows = GRADE_ORDER.map((g) => ({ letter: g, count: data.find((d) => d.letter_grade === g)?.count ?? 0 }));
  return (
    <div role="img" aria-label="Biểu đồ cột phân bố điểm chữ" className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#d9e4e0" />
          <XAxis dataKey="letter" tickLine={false} stroke="#566272" />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} stroke="#566272" width={48} />
          <Tooltip cursor={{ fill: "#f3d95b55" }} formatter={(v) => [Number(v).toLocaleString("vi-VN"), "Số bản ghi"]} labelFormatter={(l) => `Điểm ${l}`} />
          <Bar dataKey="count" radius={[2, 2, 0, 0]}>
            {rows.map((r) => (
              <Cell key={r.letter} fill={r.letter === "F" ? "#c23b2e" : "#1e3a8a"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
