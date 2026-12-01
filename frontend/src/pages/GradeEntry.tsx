import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { GradeMark } from "../components/ui/GradeMark";
import { PageHeader } from "../components/ui/PageHeader";
import { QueryState } from "../components/ui/QueryState";
import { Table, Td, Th } from "../components/ui/Table";
import { useToast } from "../components/ui/Toast";
import { parseError } from "../services/api";
import { getClass, listClassEnrollments } from "../services/classes";
import { getCourse } from "../services/courses";
import { updateGrades } from "../services/enrollments";
import type { Enrollment } from "../types";
import { formatScore } from "../utils/format";
import { STATUS_LABEL, STATUS_TONE } from "../utils/grade";

type Draft = Record<string, Record<string, string>>; // enrollmentId -> type -> giá trị ô nhập

const toDraft = (e: Enrollment, types: string[]) =>
  Object.fromEntries(types.map((t) => [t, String(e.grade_components.find((g) => g.type === t)?.score ?? "")]));

/** Rỗng hoặc ngoài khoảng 0–10 là sai; trả thông báo lỗi hoặc null. */
function checkScore(v: string) {
  if (v.trim() === "") return "Nhập điểm";
  const n = Number(v.replace(",", "."));
  if (Number.isNaN(n)) return "Không phải số";
  if (n < 0 || n > 10) return "Điểm từ 0 đến 10";
  return null;
}

export function GradeEntry() {
  const { id = "" } = useParams();
  const toast = useToast();
  const qc = useQueryClient();
  const cls = useQuery({ queryKey: ["class", id], queryFn: () => getClass(id) });
  const course = useQuery({ queryKey: ["course", cls.data?.course_id], queryFn: () => getCourse(cls.data!.course_id), enabled: !!cls.data });
  const rows = useQuery({ queryKey: ["class-enrollments", id], queryFn: () => listClassEnrollments(id) });

  const [draft, setDraft] = useState<Draft>({});
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});

  const policy = course.data?.grading_policy ?? [];
  const types = policy.map((p) => p.type);
  const locked = !!cls.data?.is_locked;

  // Khởi tạo ô nhập khi dữ liệu về lần đầu.
  useEffect(() => {
    if (rows.data && course.data) {
      setDraft(Object.fromEntries(rows.data.map((e) => [e._id, toDraft(e, types)])));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows.data === undefined, course.data?._id]);

  const isDirty = (e: Enrollment) => types.some((t) => draft[e._id]?.[t] !== toDraft(e, types)[t]);
  const hasInvalid = (e: Enrollment) => types.some((t) => checkScore(draft[e._id]?.[t] ?? "") !== null);

  async function saveRow(e: Enrollment): Promise<boolean> {
    setSaving((s) => new Set(s).add(e._id));
    setRowErrors((r) => ({ ...r, [e._id]: "" }));
    try {
      const updated = await updateGrades(
        e._id,
        types.map((t) => ({ type: t, score: Number(draft[e._id][t].replace(",", ".")) })),
      );
      // Điểm tổng kết do backend tính; FE chỉ thay bản ghi trả về vào cache.
      qc.setQueryData<Enrollment[]>(["class-enrollments", id], (old) => old?.map((x) => (x._id === updated._id ? updated : x)));
      setDraft((d) => ({ ...d, [e._id]: toDraft(updated, types) }));
      qc.invalidateQueries({ queryKey: ["transcript"] });
      return true;
    } catch (err) {
      const p = parseError(err);
      setRowErrors((r) => ({ ...r, [e._id]: p.message }));
      if (p.status === 403) qc.invalidateQueries({ queryKey: ["class", id] }); // lớp có thể vừa bị khóa
      return false;
    } finally {
      setSaving((s) => {
        const n = new Set(s);
        n.delete(e._id);
        return n;
      });
    }
  }

  async function saveAll() {
    const targets = (rows.data ?? []).filter((e) => isDirty(e) && !hasInvalid(e));
    let ok = 0;
    for (const e of targets) if (await saveRow(e)) ok++;
    if (ok === targets.length) toast.success(`Đã lưu điểm ${ok} sinh viên`);
    else toast.error(`Lưu được ${ok}/${targets.length} sinh viên. Xem lỗi ở từng dòng.`);
  }

  const dirtyCount = (rows.data ?? []).filter((e) => isDirty(e) && !hasInvalid(e)).length;
  const query = {
    isLoading: cls.isLoading || course.isLoading || rows.isLoading,
    isError: cls.isError || course.isError || rows.isError,
    error: cls.error ?? course.error ?? rows.error,
    refetch: () => Promise.all([cls.refetch(), course.refetch(), rows.refetch()]),
  };

  return (
    <section>
      <PageHeader
        title={cls.data ? `Nhập điểm ${cls.data.course_name}` : "Nhập điểm"}
        description={cls.data ? `${cls.data.class_code}, học kỳ ${cls.data.semester}` : undefined}
        actions={
          <>
            <Link to="/classes" className="inline-flex min-h-10 items-center text-sm text-bluink underline underline-offset-4">Về danh sách lớp</Link>
            {!locked && <Button disabled={dirtyCount === 0 || saving.size > 0} loading={saving.size > 0} onClick={saveAll}>Lưu {dirtyCount ? `${dirtyCount} thay đổi` : "tất cả"}</Button>}
          </>
        }
      />
      <QueryState query={query} empty={rows.data?.length === 0} emptyText="Lớp này chưa có sinh viên đăng ký.">
        {rows.data && (
          <>
            {locked && (
              <p role="status" className="mb-4 rounded-sm border border-redink/40 bg-redink-soft px-4 py-3 text-sm">
                Sổ điểm của lớp đã khóa nên chỉ xem được. Nhờ quản trị viên mở khóa nếu cần sửa điểm.
              </p>
            )}
            <Table>
              <thead>
                <tr>
                  <Th>Mã SV</Th>
                  <Th>Họ tên</Th>
                  {policy.map((p) => (
                    <Th key={p.type}>{p.label} ({Math.round(p.weight * 100)}%)</Th>
                  ))}
                  <Th>Tổng kết</Th>
                  <Th>Chữ</Th>
                  <Th>Kết quả</Th>
                  {!locked && <Th className="text-right">Lưu</Th>}
                </tr>
              </thead>
              <tbody>
                {rows.data.map((e) => (
                  <tr key={e._id} className={isDirty(e) ? "bg-marker/25" : ""}>
                    <Td className="whitespace-nowrap tabular-nums">{e.student_snapshot.student_code}</Td>
                    <Td>
                      {e.student_snapshot.full_name}
                      {rowErrors[e._id] && <span role="alert" className="block text-xs text-redink">{rowErrors[e._id]}</span>}
                    </Td>
                    {types.map((t) => {
                      const value = draft[e._id]?.[t] ?? "";
                      const err = isDirty(e) || value === "" ? checkScore(value) : null;
                      return (
                        <Td key={t}>
                          <input
                            inputMode="decimal"
                            aria-label={`${policy.find((p) => p.type === t)?.label} của ${e.student_snapshot.full_name}`}
                            aria-invalid={!!err}
                            title={err ?? undefined}
                            disabled={locked}
                            value={value}
                            onChange={(ev) => setDraft((d) => ({ ...d, [e._id]: { ...d[e._id], [t]: ev.target.value } }))}
                            className={`w-20 rounded-sm border bg-white px-2 py-1.5 text-right tabular-nums focus:border-bluink focus:outline-none focus:ring-4 focus:ring-marker/60 disabled:bg-rule/40 ${err ? "border-redink" : "border-rule-strong"}`}
                          />
                          {err && <span className="mt-0.5 block text-xs text-redink">{err}</span>}
                        </Td>
                      );
                    })}
                    <Td className="font-semibold tabular-nums">{formatScore(e.final_score_10)}</Td>
                    <Td><GradeMark letter={e.letter_grade} /></Td>
                    <Td><Badge tone={STATUS_TONE[e.result_status]}>{STATUS_LABEL[e.result_status]}</Badge></Td>
                    {!locked && (
                      <Td className="text-right">
                        <Button variant="secondary" disabled={!isDirty(e) || hasInvalid(e)} loading={saving.has(e._id)} onClick={() => saveRow(e)}>
                          Lưu
                        </Button>
                      </Td>
                    )}
                  </tr>
                ))}
              </tbody>
            </Table>
          </>
        )}
      </QueryState>
    </section>
  );
}
