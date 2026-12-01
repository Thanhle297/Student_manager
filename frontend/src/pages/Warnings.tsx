import { useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { FilterBar } from "../components/ui/FilterBar";
import { PageHeader } from "../components/ui/PageHeader";
import { Pagination } from "../components/ui/Pagination";
import { QueryState } from "../components/ui/QueryState";
import { Select } from "../components/ui/Select";
import { Table, Td, Th } from "../components/ui/Table";
import { useToast } from "../components/ui/Toast";
import { useFilters } from "../hooks/useFilters";
import { useOptions } from "../hooks/useOptions";
import { exportWarnings, listWarnings } from "../services/analytics";
import { parseError } from "../services/api";
import { formatScore } from "../utils/format";

export function Warnings() {
  const f = useFilters();
  const toast = useToast();
  const { data: options } = useOptions();
  const [exporting, setExporting] = useState(false);

  const filters = { semester: f.get("semester"), warning_level: f.get("warning_level"), faculty: f.get("faculty"), cohort: f.get("cohort") };
  const params = { ...filters, page: f.page, limit: 20 };
  const query = useQuery({ queryKey: ["warnings", params], queryFn: () => listWarnings(params), placeholderData: keepPreviousData });

  async function onExport() {
    setExporting(true);
    try {
      await exportWarnings(filters);
      toast.success("Đã xuất file Excel");
    } catch (e) {
      // Với responseType blob, thông báo lỗi nằm trong blob nên dùng thông báo chung.
      const p = parseError(e);
      toast.error(p.status === 403 ? "Bạn không có quyền xuất danh sách này" : "Không xuất được file Excel. Thử lại sau.");
    } finally {
      setExporting(false);
    }
  }

  const data = query.data;
  return (
    <section>
      <PageHeader
        title="Cảnh báo học vụ"
        description="Sinh viên bị cảnh báo theo từng học kỳ."
        actions={<Button variant="secondary" loading={exporting} onClick={onExport}>Xuất Excel</Button>}
      />
      <FilterBar>
        <Select label="Học kỳ" value={f.get("semester")} onChange={(e) => f.set({ semester: e.target.value })}>
          <option value="">Tất cả</option>
          {options?.semesters.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <Select label="Mức cảnh báo" value={f.get("warning_level")} onChange={(e) => f.set({ warning_level: e.target.value })}>
          <option value="">Tất cả</option>
          <option value="1">Mức 1</option>
          <option value="2">Mức 2</option>
        </Select>
        <Select label="Khoa" value={f.get("faculty")} onChange={(e) => f.set({ faculty: e.target.value })}>
          <option value="">Tất cả</option>
          {options?.faculties.map((x) => <option key={x}>{x}</option>)}
        </Select>
        <Select label="Khóa" value={f.get("cohort")} onChange={(e) => f.set({ cohort: e.target.value })}>
          <option value="">Tất cả</option>
          {options?.cohorts.map((x) => <option key={x}>{x}</option>)}
        </Select>
      </FilterBar>
      <QueryState query={query} empty={data?.items.length === 0} emptyText="Không có sinh viên nào bị cảnh báo trong phạm vi này.">
        {data && (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Mã SV</Th><Th>Họ tên</Th><Th>Lớp</Th><Th>Học kỳ</Th><Th>GPA học kỳ</Th><Th>GPA tích lũy</Th><Th>Tín chỉ F</Th><Th>Mức</Th><Th>Lý do</Th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((w) => (
                  <tr key={w._id}>
                    <Td className="tabular-nums"><Link to={`/transcript/${w.student_code}`} className="text-bluink underline-offset-4 hover:underline">{w.student_code}</Link></Td>
                    <Td>{w.full_name}</Td>
                    <Td>{w.class_admin}</Td>
                    <Td>{w.semester}</Td>
                    <Td className="tabular-nums">{formatScore(w.semester_gpa_4, 2)}</Td>
                    <Td className="tabular-nums">{formatScore(w.cumulative_gpa_4, 2)}</Td>
                    <Td className="tabular-nums">{w.failed_f_credits_accumulated}</Td>
                    <Td><Badge tone={w.warning_level === 2 ? "fail" : "warn"}>Mức {w.warning_level}</Badge></Td>
                    <Td className="min-w-64 text-xs">{w.reasons.join("; ")}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={data.page} totalPages={data.total_pages} total={data.total} onChange={(page) => f.set({ page })} />
          </>
        )}
      </QueryState>
    </section>
  );
}
