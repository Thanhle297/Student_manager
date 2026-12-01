import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "../components/ui/Badge";
import { GradeMark } from "../components/ui/GradeMark";
import { PageHeader } from "../components/ui/PageHeader";
import { QueryState } from "../components/ui/QueryState";
import { StatCard } from "../components/ui/StatCard";
import { Table, Td, Th } from "../components/ui/Table";
import { useAuth } from "../hooks/useAuth";
import { getTranscript } from "../services/enrollments";
import { getStudent } from "../services/students";
import { componentLabel, formatScore } from "../utils/format";
import { STATUS_LABEL, STATUS_TONE } from "../utils/grade";

/** Mã "me" nghĩa là bảng điểm của chính sinh viên đăng nhập. */
export function useTranscript(codeParam: string) {
  const { user } = useAuth();
  const isMe = codeParam === "me";
  const profile = useQuery({
    queryKey: ["student", user?.linked_profile_id],
    queryFn: () => getStudent(user!.linked_profile_id!),
    enabled: isMe && !!user?.linked_profile_id,
  });
  const code = isMe ? profile.data?.student_code : codeParam;
  const transcript = useQuery({
    queryKey: ["transcript", code],
    queryFn: () => getTranscript(code!),
    enabled: !!code,
  });
  // Gộp trạng thái của hai truy vấn nối tiếp để QueryState hiển thị đúng.
  const waiting = isMe && profile.isLoading;
  return {
    data: transcript.data,
    isLoading: waiting || transcript.isLoading,
    isError: profile.isError || transcript.isError,
    error: profile.error ?? transcript.error,
    refetch: () => Promise.all([profile.refetch(), transcript.refetch()]),
  };
}

export function Transcript() {
  const { code = "" } = useParams();
  const { user } = useAuth();
  const query = useTranscript(code);
  const t = query.data;
  const canSeeProfile = user?.role !== "STUDENT";

  return (
    <section>
      <PageHeader
        title={t ? `Bảng điểm ${t.student.full_name}` : "Bảng điểm"}
        description={t ? `${t.student.student_code}, ${t.student.faculty}, lớp ${t.student.class_admin}` : undefined}
        actions={t && canSeeProfile && <Link to={`/students/${t.student._id}`} className="text-sm text-bluink underline underline-offset-4">Xem hồ sơ</Link>}
      />
      <QueryState query={query} empty={t?.semesters.length === 0} emptyText="Chưa có điểm học phần nào.">
        {t && (
          <>
            {t.cumulative && (
              <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="GPA tích lũy (hệ 4)" value={formatScore(t.cumulative.gpa_4, 2)} />
                <StatCard label="GPA tích lũy (hệ 10)" value={formatScore(t.cumulative.gpa_10, 2)} />
                <StatCard label="Tín chỉ tính GPA" value={t.cumulative.credits_counted} />
                {t.student.academic_summary && (
                  <StatCard
                    label="Tín chỉ tích lũy"
                    value={`${t.student.academic_summary.credits_earned}/${t.student.academic_summary.required_credits}`}
                    hint={t.student.academic_summary.warning_level ? `Cảnh báo học vụ mức ${t.student.academic_summary.warning_level}` : undefined}
                  />
                )}
              </div>
            )}
            <div className="space-y-10">
              {t.semesters.map((sem) => {
                // Mỗi học phần có số cột điểm thành phần khác nhau: lấy hợp các loại điểm trong học kỳ.
                const types = [...new Set(sem.courses.flatMap((c) => c.grade_components.map((g) => g.type)))];
                return (
                  <div key={sem.semester}>
                    <div className="mb-3 flex flex-wrap items-baseline gap-x-4">
                      <h2 className="text-2xl font-semibold">Học kỳ {sem.semester}</h2>
                      <p className="text-sm text-muted">
                        GPA học kỳ {formatScore(sem.gpa.gpa_4, 2)} (hệ 4), {formatScore(sem.gpa.gpa_10, 2)} (hệ 10)
                      </p>
                    </div>
                    <Table>
                      <thead>
                        <tr>
                          <Th>Mã HP</Th>
                          <Th>Tên học phần</Th>
                          <Th>Tín chỉ</Th>
                          {types.map((ty) => (
                            <Th key={ty}>{componentLabel(ty)}</Th>
                          ))}
                          <Th>Điểm 10</Th>
                          <Th>Điểm 4</Th>
                          <Th>Điểm chữ</Th>
                          <Th>Kết quả</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {sem.courses.map((c) => (
                          <tr key={c._id}>
                            <Td className="whitespace-nowrap">{c.course_snapshot.course_code}</Td>
                            <Td>
                              {c.course_snapshot.course_name}
                              {c.attempt > 1 && <span className="ml-2 text-xs text-muted">học lần {c.attempt}</span>}
                            </Td>
                            <Td className="tabular-nums">{c.course_snapshot.credits}</Td>
                            {types.map((ty) => (
                              <Td key={ty} className="tabular-nums">
                                {formatScore(c.grade_components.find((g) => g.type === ty)?.score)}
                              </Td>
                            ))}
                            <Td className="font-semibold tabular-nums">{formatScore(c.final_score_10)}</Td>
                            <Td className="tabular-nums">{formatScore(c.final_score_4)}</Td>
                            <Td>
                              <GradeMark letter={c.letter_grade} />
                            </Td>
                            <Td>
                              <Badge tone={STATUS_TONE[c.result_status]}>{STATUS_LABEL[c.result_status]}</Badge>
                            </Td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </QueryState>
    </section>
  );
}
