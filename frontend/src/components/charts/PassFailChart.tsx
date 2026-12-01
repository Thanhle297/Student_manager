import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface OutcomeRow {
  name: string;
  passed: number;
  failed: number;
  banned: number;
}

/** Số lượt Đạt, Trượt, Cấm thi theo từng nhóm (khoa hoặc học phần), xếp chồng ngang. */
export function PassFailChart({ data }: { data: OutcomeRow[] }) {
  const height = Math.max(200, data.length * 44 + 60);
  return (
    <div role="img" aria-label="Biểu đồ cột chồng kết quả Đạt, Trượt, Cấm thi" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke="#d9e4e0" />
          <XAxis type="number" allowDecimals={false} tickLine={false} stroke="#566272" />
          <YAxis type="category" dataKey="name" width={150} tickLine={false} stroke="#566272" tick={{ fontSize: 12 }} />
          <Tooltip cursor={{ fill: "#f3d95b55" }} formatter={(v) => Number(v).toLocaleString("vi-VN")} />
          <Legend />
          <Bar dataKey="passed" name="Đạt" stackId="a" fill="#2f6b4f" />
          <Bar dataKey="failed" name="Trượt" stackId="a" fill="#c23b2e" />
          <Bar dataKey="banned" name="Cấm thi" stackId="a" fill="#b8a02a" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
