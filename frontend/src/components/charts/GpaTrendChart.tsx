import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function GpaTrendChart({ data }: { data: { semester: string; gpa_4: number }[] }) {
  return (
    <div role="img" aria-label="Biểu đồ đường GPA theo học kỳ" className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#d9e4e0" />
          <XAxis dataKey="semester" tickLine={false} stroke="#566272" />
          <YAxis domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} tickLine={false} axisLine={false} stroke="#566272" width={32} />
          <Tooltip formatter={(v) => [Number(v).toLocaleString("vi-VN"), "GPA (hệ 4)"]} labelFormatter={(l) => `Học kỳ ${l}`} />
          <Line type="monotone" dataKey="gpa_4" stroke="#1e3a8a" strokeWidth={2.5} dot={{ r: 4, fill: "#1e3a8a" }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
