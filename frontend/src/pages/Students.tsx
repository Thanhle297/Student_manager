import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { StudentForm } from "../components/forms/StudentForm";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { FilterBar } from "../components/ui/FilterBar";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { PageHeader } from "../components/ui/PageHeader";
import { Pagination } from "../components/ui/Pagination";
import { QueryState } from "../components/ui/QueryState";
import { Select } from "../components/ui/Select";
import { Table, Td, Th } from "../components/ui/Table";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../hooks/useAuth";
import { useDebounce } from "../hooks/useDebounce";
import { useFilters } from "../hooks/useFilters";
import { useOptions } from "../hooks/useOptions";
import { parseError } from "../services/api";
import { deleteStudent, listStudents } from "../services/students";
import type { Student } from "../types";
import { formatScore } from "../utils/format";

export function Students() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const f = useFilters();
  const toast = useToast();
  const qc = useQueryClient();
  const { data: options } = useOptions();

  const [q, setQ] = useState(f.get("q"));
  const debouncedQ = useDebounce(q, 300);
  useEffect(() => {
    if (debouncedQ !== f.get("q")) f.set({ q: debouncedQ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  const [editing, setEditing] = useState<Student | "new" | null>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);

  const params = { q: f.get("q"), faculty: f.get("faculty"), cohort: f.get("cohort"), status: f.get("status"), page: f.page, limit: 20 };
  const query = useQuery({ queryKey: ["students", params], queryFn: () => listStudents(params), placeholderData: keepPreviousData });

  const remove = useMutation({
    mutationFn: (s: Student) => deleteStudent(s._id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students"] });
      toast.success("Đã xóa sinh viên");
      setDeleting(null);
    },
    onError: (e) => {
      toast.error(parseError(e).message);
      setDeleting(null);
    },
  });

  const data = query.data;
  return (
    <section>
      <PageHeader
        title="Sinh viên"
        description={isAdmin ? "Thêm, sửa và xóa hồ sơ sinh viên." : "Sinh viên thuộc các lớp bạn giảng dạy."}
        actions={isAdmin && <Button onClick={() => setEditing("new")}>Thêm sinh viên</Button>}
      />
      <FilterBar>
        <Input label="Tìm theo tên hoặc mã" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select label="Khoa" value={f.get("faculty")} onChange={(e) => f.set({ faculty: e.target.value })}>
          <option value="">Tất cả</option>
          {options?.faculties.map((x) => <option key={x}>{x}</option>)}
        </Select>
        <Select label="Khóa" value={f.get("cohort")} onChange={(e) => f.set({ cohort: e.target.value })}>
          <option value="">Tất cả</option>
          {options?.cohorts.map((x) => <option key={x}>{x}</option>)}
        </Select>
        <Select label="Trạng thái" value={f.get("status")} onChange={(e) => f.set({ status: e.target.value })}>
          <option value="">Tất cả</option>
          <option value="ACTIVE">Đang học</option>
          <option value="GRADUATED">Đã tốt nghiệp</option>
        </Select>
      </FilterBar>

      <QueryState query={query} empty={data?.items.length === 0} emptyText="Không có sinh viên nào khớp bộ lọc.">
        {data && (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Mã SV</Th>
                  <Th>Họ tên</Th>
                  <Th>Khoa</Th>
                  <Th>Khóa</Th>
                  <Th>Lớp</Th>
                  <Th>GPA (hệ 4)</Th>
                  <Th>Trạng thái</Th>
                  <Th className="text-right">Thao tác</Th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((s) => (
                  <tr key={s._id} className="hover:bg-marker/20">
                    <Td className="font-medium tabular-nums">
                      <Link to={`/students/${s._id}`} className="text-bluink underline-offset-4 hover:underline">
                        {s.student_code}
                      </Link>
                    </Td>
                    <Td>{s.full_name}</Td>
                    <Td>{s.faculty}</Td>
                    <Td>{s.cohort}</Td>
                    <Td>{s.class_admin}</Td>
                    <Td className="tabular-nums">{formatScore(s.academic_summary?.cumulative_gpa_4, 2)}</Td>
                    <Td>
                      <Badge tone={s.status === "ACTIVE" ? "info" : "neutral"}>{s.status === "ACTIVE" ? "Đang học" : "Đã tốt nghiệp"}</Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-right">
                      <Link to={`/transcript/${s.student_code}`} className="mr-3 text-bluink underline-offset-4 hover:underline">
                        Bảng điểm
                      </Link>
                      {isAdmin && (
                        <>
                          <button className="mr-3 text-bluink underline-offset-4 hover:underline" onClick={() => setEditing(s)}>
                            Sửa
                          </button>
                          <button className="text-redink underline-offset-4 hover:underline" onClick={() => setDeleting(s)}>
                            Xóa
                          </button>
                        </>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={data.page} totalPages={data.total_pages} total={data.total} onChange={(page) => f.set({ page })} />
          </>
        )}
      </QueryState>

      <Modal open={editing !== null} wide title={editing === "new" ? "Thêm sinh viên" : "Sửa hồ sơ sinh viên"} onClose={() => setEditing(null)}>
        {editing !== null && (
          <StudentForm student={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} onCancel={() => setEditing(null)} />
        )}
      </Modal>
      <ConfirmDialog
        open={!!deleting}
        title="Xóa sinh viên"
        message={deleting ? `Xóa ${deleting.full_name} (${deleting.student_code}) khỏi danh sách? Bảng điểm vẫn được giữ lại.` : ""}
        confirmText="Xóa sinh viên"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
        onClose={() => setDeleting(null)}
      />
    </section>
  );
}
