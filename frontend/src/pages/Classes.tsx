import { useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClassForm } from "../components/forms/ClassForm";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { FilterBar } from "../components/ui/FilterBar";
import { Modal } from "../components/ui/Modal";
import { PageHeader } from "../components/ui/PageHeader";
import { Pagination } from "../components/ui/Pagination";
import { QueryState } from "../components/ui/QueryState";
import { Select } from "../components/ui/Select";
import { Table, Td, Th } from "../components/ui/Table";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../hooks/useAuth";
import { useFilters } from "../hooks/useFilters";
import { useOptions } from "../hooks/useOptions";
import { parseError } from "../services/api";
import { listClasses, lockClass, unlockClass } from "../services/classes";
import type { ClassItem } from "../types";

export function Classes() {
  const isAdmin = useAuth().user?.role === "ADMIN";
  const f = useFilters();
  const toast = useToast();
  const qc = useQueryClient();
  const { data: options } = useOptions();
  const [creating, setCreating] = useState(false);
  const [locking, setLocking] = useState<ClassItem | null>(null);

  const params = { semester: f.get("semester"), is_locked: f.get("is_locked"), page: f.page, limit: 20 };
  const query = useQuery({ queryKey: ["classes", params], queryFn: () => listClasses(params), placeholderData: keepPreviousData });

  const onSettled = () => qc.invalidateQueries({ queryKey: ["classes"] });
  const lock = useMutation({
    mutationFn: (c: ClassItem) => lockClass(c._id),
    onSuccess: () => toast.success("Đã khóa sổ điểm của lớp"),
    onError: (e) => toast.error(parseError(e).message),
    onSettled: () => {
      onSettled();
      setLocking(null);
    },
  });
  const unlock = useMutation({
    mutationFn: (c: ClassItem) => unlockClass(c._id),
    onSuccess: () => toast.success("Đã mở khóa sổ điểm của lớp"),
    onError: (e) => toast.error(parseError(e).message),
    onSettled,
  });

  const data = query.data;
  return (
    <section>
      <PageHeader
        title="Lớp học phần"
        description={isAdmin ? undefined : "Các lớp bạn được phân công giảng dạy."}
        actions={isAdmin && <Button onClick={() => setCreating(true)}>Tạo lớp học phần</Button>}
      />
      <FilterBar>
        <Select label="Học kỳ" value={f.get("semester")} onChange={(e) => f.set({ semester: e.target.value })}>
          <option value="">Tất cả</option>
          {options?.semesters.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <Select label="Sổ điểm" value={f.get("is_locked")} onChange={(e) => f.set({ is_locked: e.target.value })}>
          <option value="">Tất cả</option>
          <option value="false">Đang mở</option>
          <option value="true">Đã khóa</option>
        </Select>
      </FilterBar>

      <QueryState query={query} empty={data?.items.length === 0} emptyText="Không có lớp học phần nào khớp bộ lọc.">
        {data && (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Mã lớp</Th>
                  <Th>Học phần</Th>
                  <Th>Học kỳ</Th>
                  <Th>Giảng viên</Th>
                  <Th>Sĩ số</Th>
                  <Th>Sổ điểm</Th>
                  <Th className="text-right">Thao tác</Th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((c) => (
                  <tr key={c._id}>
                    <Td className="whitespace-nowrap font-medium">{c.class_code}</Td>
                    <Td>{c.course_name}<span className="block text-xs text-muted">{c.course_code}, lớp {c.class_admin}</span></Td>
                    <Td>{c.semester}</Td>
                    <Td>{c.lecturer_id}</Td>
                    <Td className="tabular-nums">{c.enrolled_count}/{c.max_students}</Td>
                    <Td><Badge tone={c.is_locked ? "fail" : "pass"}>{c.is_locked ? "Đã khóa" : "Đang mở"}</Badge></Td>
                    <Td className="whitespace-nowrap text-right">
                      <Link to={`/classes/${c._id}/grades`} className="mr-3 text-bluink underline-offset-4 hover:underline">
                        {c.is_locked ? "Xem điểm" : "Nhập điểm"}
                      </Link>
                      {!c.is_locked && (
                        <button className="text-redink underline-offset-4 hover:underline" onClick={() => setLocking(c)}>Khóa sổ</button>
                      )}
                      {c.is_locked && isAdmin && (
                        <button className="text-bluink underline-offset-4 hover:underline" disabled={unlock.isPending} onClick={() => unlock.mutate(c)}>Mở khóa</button>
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

      <Modal open={creating} wide title="Tạo lớp học phần" onClose={() => setCreating(false)}>
        {creating && <ClassForm onDone={() => setCreating(false)} onCancel={() => setCreating(false)} />}
      </Modal>
      <ConfirmDialog
        open={!!locking}
        title="Khóa sổ điểm"
        message={locking ? `Sau khi khóa, lớp ${locking.class_code} không nhập hoặc sửa điểm được nữa. ${isAdmin ? "" : "Chỉ quản trị viên mới mở khóa lại được."}` : ""}
        confirmText="Khóa sổ"
        loading={lock.isPending}
        onConfirm={() => locking && lock.mutate(locking)}
        onClose={() => setLocking(null)}
      />
    </section>
  );
}
