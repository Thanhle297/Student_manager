import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "../components/ui/Badge";
import { PageHeader } from "../components/ui/PageHeader";
import { QueryState } from "../components/ui/QueryState";
import { StatCard } from "../components/ui/StatCard";
import { getStudent } from "../services/students";
import { formatDate, formatScore } from "../utils/format";

export function StudentDetail() {
  const { id = "" } = useParams();
  const query = useQuery({ queryKey: ["student", id], queryFn: () => getStudent(id) });
  const s = query.data;

  const info: [string, string][] = s
    ? [
        ["Mã sinh viên", s.student_code],
        ["Ngày sinh", formatDate(s.dob)],
        ["Giới tính", s.gender],
        ["Khoa", s.faculty],
        ["Ngành", s.major],
        ["Chương trình", s.program_name],
        ["Khóa", s.cohort],
        ["Lớp", s.class_admin],
        ["Năm học", String(s.year_level)],
        ["Email", s.contact?.email ?? "–"],
        ["Điện thoại", s.contact?.phone ?? "–"],
        ["Địa chỉ", s.contact?.address ?? "–"],
      ]
    : [];

  return (
    <section>
      <PageHeader
        title={s?.full_name ?? "Hồ sơ sinh viên"}
        actions={
          s && (
            <Link to={`/transcript/${s.student_code}`} className="inline-flex min-h-10 items-center rounded-sm bg-bluink px-4 text-sm font-medium text-white hover:bg-bluink-dark">
              Xem bảng điểm
            </Link>
          )
        }
      />
      <QueryState query={query}>
        {s && (
          <>
            <div className="mb-6 grid gap-3 sm:grid-cols-3">
              <StatCard label="GPA tích lũy (hệ 4)" value={formatScore(s.academic_summary.cumulative_gpa_4, 2)} />
              <StatCard label="Tín chỉ tích lũy" value={`${s.academic_summary.credits_earned}/${s.academic_summary.required_credits}`} />
              <StatCard
                label="Cảnh báo học vụ"
                value={s.academic_summary.warning_level ? `Mức ${s.academic_summary.warning_level}` : "Không"}
                tone={s.academic_summary.warning_level ? "red" : undefined}
              />
            </div>
            <div className="mb-3">
              <Badge tone={s.status === "ACTIVE" ? "info" : "neutral"}>{s.status === "ACTIVE" ? "Đang học" : "Đã tốt nghiệp"}</Badge>
            </div>
            <dl className="grid gap-x-8 gap-y-4 rounded-sm border border-rule-strong bg-sheet p-5 sm:grid-cols-2 lg:grid-cols-3">
              {info.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-sm text-muted">{k}</dt>
                  <dd className="mt-0.5 font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </QueryState>
    </section>
  );
}
