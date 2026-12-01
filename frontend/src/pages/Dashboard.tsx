import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { GpaTrendChart } from "../components/charts/GpaTrendChart";
import { GradeDistributionChart } from "../components/charts/GradeDistributionChart";
import { PassFailChart, type OutcomeRow } from "../components/charts/PassFailChart";
import { FilterBar } from "../components/ui/FilterBar";
import { PageHeader } from "../components/ui/PageHeader";
import { Panel } from "../components/ui/Panel";
import { QueryState } from "../components/ui/QueryState";
import { Select } from "../components/ui/Select";
import { StatCard } from "../components/ui/StatCard";
import { Table, Td, Th } from "../components/ui/Table";
import { useAuth } from "../hooks/useAuth";
import { useOptions } from "../hooks/useOptions";
import { courseSummary, facultySummary, gradeDistribution, topStudents } from "../services/analytics";
import { formatInt, formatScore } from "../utils/format";
import { useTranscript } from "./Transcript";

/** Gộp các dòng (khoa × học kỳ) thành một dòng cho mỗi nhóm. */
function groupOutcomes<T extends { passed: number; failed: number; banned: number }>(rows: T[], key: (r: T) => string): OutcomeRow[] {
  const map = new Map<string, OutcomeRow>();
  for (const r of rows) {
    const k = key(r);
    const cur = map.get(k) ?? { name: k, passed: 0, failed: 0, banned: 0 };
    cur.passed += r.passed;
    cur.failed += r.failed;
    cur.banned += r.banned;
    map.set(k, cur);
  }
  return [...map.values()];
}

function OutcomeStats({ rows }: { rows: OutcomeRow[] }) {
  const total = rows.reduce((s, r) => s + r.passed + r.failed + r.banned, 0);
  const passed = rows.reduce((s, r) => s + r.passed, 0);
  const banned = rows.reduce((s, r) => s + r.banned, 0);
  return (
    <div className="mb-6 grid gap-3 sm:grid-cols-3">
      <StatCard label="Lượt học phần đã có điểm" value={formatInt(total)} />
      <StatCard label="Tỷ lệ Đạt" value={total ? `${formatScore((passed / total) * 100)}%` : "–"} />
      <StatCard label="Lượt cấm thi" value={formatInt(banned)} tone={banned ? "red" : undefined} />
    </div>
  );
}

function AdminDashboard() {
  const { data: options } = useOptions();
  const [semester, setSemester] = useState("");
  const [faculty, setFaculty] = useState("");
  const scope = { semester, faculty };
  const summary = useQuery({ queryKey: ["faculty-summary", scope], queryFn: () => facultySummary(scope) });
  const grades = useQuery({ queryKey: ["grade-distribution", scope], queryFn: () => gradeDistribution(scope) });
  const top = useQuery({ queryKey: ["top-students", faculty], queryFn: () => topStudents({ faculty, limit: 10 }) });
  const outcomes = groupOutcomes(summary.data ?? [], (r) => r.faculty);

  return (
    <>
      <FilterBar>
        <Select label="Học kỳ" value={semester} onChange={(e) => setSemester(e.target.value)}>
          <option value="">Tất cả học kỳ</option>
          {options?.semesters.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <Select label="Khoa" value={faculty} onChange={(e) => setFaculty(e.target.value)}>
          <option value="">Toàn trường</option>
          {options?.faculties.map((f) => <option key={f}>{f}</option>)}
        </Select>
      </FilterBar>
      <QueryState query={summary} empty={outcomes.length === 0} emptyText="Chưa có điểm nào trong phạm vi đã chọn.">
        <OutcomeStats rows={outcomes} />
        <div className="grid gap-6 xl:grid-cols-2">
          <Panel title="Đạt, trượt và cấm thi theo khoa"><PassFailChart data={outcomes} /></Panel>
          <Panel title="Phân bố điểm chữ">
            <QueryState query={grades} empty={grades.data?.length === 0}>
              <GradeDistributionChart data={grades.data ?? []} />
            </QueryState>
          </Panel>
        </div>
      </QueryState>
      <div className="mt-6">
        <Panel title="Sinh viên có GPA cao nhất">
          <QueryState query={top} empty={top.data?.length === 0}>
            <Table>
              <thead>
                <tr><Th>Hạng</Th><Th>Mã SV</Th><Th>Họ tên</Th><Th>Lớp</Th><Th>GPA (hệ 4)</Th><Th>Tín chỉ</Th></tr>
              </thead>
              <tbody>
                {top.data?.map((s) => (
                  <tr key={s._id}>
                    <Td className="font-serif text-lg font-semibold">{s.rank}</Td>
                    <Td className="tabular-nums"><Link to={`/transcript/${s.student_code}`} className="text-bluink underline-offset-4 hover:underline">{s.student_code}</Link></Td>
                    <Td>{s.full_name}</Td>
                    <Td>{s.class_admin}</Td>
                    <Td className="font-semibold tabular-nums">{formatScore(s.academic_summary.cumulative_gpa_4, 2)}</Td>
                    <Td className="tabular-nums">{s.academic_summary.credits_earned}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </QueryState>
        </Panel>
      </div>
    </>
  );
}

function LecturerDashboard() {
  const { data: options } = useOptions();
  const [semester, setSemester] = useState("");
  const scope = { semester };
  const courses = useQuery({ queryKey: ["course-summary", scope], queryFn: () => courseSummary(scope) });
  const grades = useQuery({ queryKey: ["grade-distribution", scope], queryFn: () => gradeDistribution(scope) });
  const outcomes = groupOutcomes(courses.data ?? [], (r) => `${r.course_code} ${r.course_name}`);

  return (
    <>
      <FilterBar>
        <Select label="Học kỳ" value={semester} onChange={(e) => setSemester(e.target.value)}>
          <option value="">Tất cả học kỳ</option>
          {options?.semesters.map((s) => <option key={s}>{s}</option>)}
        </Select>
      </FilterBar>
      <QueryState query={courses} empty={outcomes.length === 0} emptyText="Các lớp bạn dạy chưa có điểm trong học kỳ này.">
        <OutcomeStats rows={outcomes} />
        <div className="grid gap-6 xl:grid-cols-2">
          <Panel title="Kết quả theo học phần"><PassFailChart data={outcomes} /></Panel>
          <Panel title="Phân bố điểm chữ">
            <QueryState query={grades} empty={grades.data?.length === 0}>
              <GradeDistributionChart data={grades.data ?? []} />
            </QueryState>
          </Panel>
        </div>
      </QueryState>
    </>
  );
}

function StudentDashboard() {
  const query = useTranscript("me");
  const t = query.data;
  const summary = t?.student.academic_summary;
  const pct = summary ? Math.min(100, Math.round((summary.credits_earned / summary.required_credits) * 100)) : 0;

  return (
    <QueryState query={query} empty={!t}>
      {t && summary && (
        <>
          {summary.warning_level > 0 && (
            <p role="alert" className="mb-6 rounded-sm border border-redink/40 bg-redink-soft px-4 py-3 text-sm">
              <strong className="text-redink">Cảnh báo học vụ mức {summary.warning_level}.</strong> Liên hệ cố vấn học tập để lên kế hoạch học lại các học phần chưa đạt.
            </p>
          )}
          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            <StatCard label="GPA tích lũy (hệ 4)" value={formatScore(summary.cumulative_gpa_4, 2)} />
            <StatCard label="GPA tích lũy (hệ 10)" value={formatScore(summary.cumulative_gpa_10, 2)} />
            <StatCard label="Tín chỉ tích lũy" value={`${summary.credits_earned}/${summary.required_credits}`} />
          </div>
          <div className="mb-6" role="img" aria-label={`Đã tích lũy ${pct}% số tín chỉ cần có`}>
            <div className="h-2 overflow-hidden rounded-sm bg-rule"><div className="h-full bg-bluink" style={{ width: `${pct}%` }} /></div>
            <p className="mt-1 text-sm text-muted">Hoàn thành {pct}% chương trình đào tạo</p>
          </div>
          <Panel title="GPA theo học kỳ">
            {t.semesters.length ? (
              <GpaTrendChart data={t.semesters.map((s) => ({ semester: s.semester, gpa_4: s.gpa.gpa_4 }))} />
            ) : (
              <p className="text-muted">Chưa có điểm học kỳ nào.</p>
            )}
          </Panel>
          <Link to="/transcript/me" className="mt-4 inline-block text-bluink underline underline-offset-4">Xem bảng điểm chi tiết</Link>
        </>
      )}
    </QueryState>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  if (!user) return null;
  const title = user.role === "STUDENT" ? "Tiến độ học tập" : "Tổng quan";
  const description = {
    ADMIN: "Kết quả học tập toàn trường.",
    LECTURER: "Kết quả của các lớp bạn đang dạy.",
    STUDENT: "Kết quả học tập của bạn.",
  }[user.role];
  return (
    <section>
      <PageHeader title={title} description={description} />
      {user.role === "ADMIN" && <AdminDashboard />}
      {user.role === "LECTURER" && <LecturerDashboard />}
      {user.role === "STUDENT" && <StudentDashboard />}
    </section>
  );
}
