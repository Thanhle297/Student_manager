import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CourseForm } from "../components/forms/CourseForm";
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
import { deleteCourse, listCourses } from "../services/courses";
import type { Course } from "../types";
import { COURSE_TYPE_LABEL } from "../utils/format";

export function Courses() {
  const isAdmin = useAuth().user?.role === "ADMIN";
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

  const [editing, setEditing] = useState<Course | "new" | null>(null);
  const [deactivating, setDeactivating] = useState<Course | null>(null);

  const params = { q: f.get("q"), knowledge_block: f.get("knowledge_block"), course_type: f.get("course_type"), is_active: f.get("is_active"), page: f.page, limit: 20 };
  const query = useQuery({ queryKey: ["courses", params], queryFn: () => listCourses(params), placeholderData: keepPreviousData });

  const deactivate = useMutation({
    mutationFn: (c: Course) => deleteCourse(c._id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["courses"] });
      toast.success("Đã ngừng hoạt động học phần");
      setDeactivating(null);
    },
    onError: (e) => {
      toast.error(parseError(e).message);
      setDeactivating(null);
    },
  });

  const data = query.data;
  return (
    <section>
      <PageHeader
        title="Học phần"
        description={isAdmin ? "Quản lý học phần và cách tính điểm thành phần." : undefined}
        actions={isAdmin && <Button onClick={() => setEditing("new")}>Thêm học phần</Button>}
      />
      <FilterBar>
        <Input label="Tìm theo tên hoặc mã" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select label="Khối kiến thức" value={f.get("knowledge_block")} onChange={(e) => f.set({ knowledge_block: e.target.value })}>
          <option value="">Tất cả</option>
          {options?.knowledge_blocks.map((k) => <option key={k}>{k}</option>)}
        </Select>
        <Select label="Loại học phần" value={f.get("course_type")} onChange={(e) => f.set({ course_type: e.target.value })}>
          <option value="">Tất cả</option>
          {Object.entries(COURSE_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select label="Trạng thái" value={f.get("is_active")} onChange={(e) => f.set({ is_active: e.target.value })}>
          <option value="">Tất cả</option>
          <option value="true">Đang hoạt động</option>
          <option value="false">Ngừng hoạt động</option>
        </Select>
      </FilterBar>

      <QueryState query={query} empty={data?.items.length === 0} emptyText="Không có học phần nào khớp bộ lọc.">
        {data && (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Mã HP</Th>
                  <Th>Tên học phần</Th>
                  <Th>Tín chỉ</Th>
                  <Th>Loại</Th>
                  <Th>Cách tính điểm</Th>
                  <Th>Trạng thái</Th>
                  {isAdmin && <Th className="text-right">Thao tác</Th>}
                </tr>
              </thead>
              <tbody>
                {data.items.map((c) => (
                  <tr key={c._id}>
                    <Td className="whitespace-nowrap font-medium">{c.course_code}</Td>
                    <Td>
                      {c.course_name}
                      <span className="block text-xs text-muted">{c.knowledge_block}</span>
                    </Td>
                    <Td className="tabular-nums">{c.credits}</Td>
                    <Td>{COURSE_TYPE_LABEL[c.course_type]}</Td>
                    <Td className="text-xs">
                      {c.grading_policy.map((g) => `${g.label} ${Math.round(g.weight * 100)}%`).join(", ")}
                    </Td>
                    <Td>
                      <Badge tone={c.is_active ? "pass" : "neutral"}>{c.is_active ? "Hoạt động" : "Ngừng"}</Badge>
                    </Td>
                    {isAdmin && (
                      <Td className="whitespace-nowrap text-right">
                        <button className="mr-3 text-bluink underline-offset-4 hover:underline" onClick={() => setEditing(c)}>Sửa</button>
                        {c.is_active && (
                          <button className="text-redink underline-offset-4 hover:underline" onClick={() => setDeactivating(c)}>Ngừng</button>
                        )}
                      </Td>
                    )}
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={data.page} totalPages={data.total_pages} total={data.total} onChange={(page) => f.set({ page })} />
          </>
        )}
      </QueryState>

      <Modal open={editing !== null} wide title={editing === "new" ? "Thêm học phần" : "Sửa học phần"} onClose={() => setEditing(null)}>
        {editing !== null && <CourseForm course={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} onCancel={() => setEditing(null)} />}
      </Modal>
      <ConfirmDialog
        open={!!deactivating}
        title="Ngừng hoạt động học phần"
        message={deactivating ? `Ngừng hoạt động ${deactivating.course_code} – ${deactivating.course_name}? Bảng điểm đã có vẫn được giữ nguyên.` : ""}
        confirmText="Ngừng hoạt động"
        loading={deactivate.isPending}
        onConfirm={() => deactivating && deactivate.mutate(deactivating)}
        onClose={() => setDeactivating(null)}
      />
    </section>
  );
}
