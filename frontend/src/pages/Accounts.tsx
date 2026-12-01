import { useEffect, useState, type FormEvent } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { FilterBar } from "../components/ui/FilterBar";
import { Input } from "../components/ui/Input";
import { PageHeader } from "../components/ui/PageHeader";
import { Pagination } from "../components/ui/Pagination";
import { QueryState } from "../components/ui/QueryState";
import { Select } from "../components/ui/Select";
import { Table, Td, Th } from "../components/ui/Table";
import { useDebounce } from "../hooks/useDebounce";
import { listAccounts, listLearningLogs } from "../services/admin";
import type { LogEvent } from "../types";
import { formatDateTime } from "../utils/format";
import { ROLE_LABEL } from "../utils/permissions";

const EVENT_LABEL: Record<LogEvent, string> = {
  ATTENDANCE_RECORDED: "Điểm danh",
  ASSIGNMENT_SUBMITTED: "Nộp bài",
  MATERIAL_VIEWED: "Xem tài liệu",
  GRADE_UPDATED: "Cập nhật điểm",
};

function AccountsTab() {
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const dq = useDebounce(q, 300);
  useEffect(() => setPage(1), [dq, role]);
  const params = { q: dq, role, page, limit: 20 };
  const query = useQuery({ queryKey: ["accounts", params], queryFn: () => listAccounts(params), placeholderData: keepPreviousData });
  const data = query.data;

  return (
    <>
      <FilterBar>
        <Input label="Tìm theo tên đăng nhập hoặc email" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select label="Vai trò" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">Tất cả</option>
          {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </FilterBar>
      <QueryState query={query} empty={data?.items.length === 0} emptyText="Không có tài khoản nào khớp bộ lọc.">
        {data && (
          <>
            <Table>
              <thead><tr><Th>Tên đăng nhập</Th><Th>Email</Th><Th>Vai trò</Th><Th>Hồ sơ liên kết</Th><Th>Trạng thái</Th></tr></thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a._id}>
                    <Td className="font-medium">{a.username}</Td>
                    <Td>{a.email}</Td>
                    <Td><Badge tone="info">{ROLE_LABEL[a.role]}</Badge></Td>
                    <Td className="tabular-nums">{a.linked_profile_id ?? "–"}</Td>
                    <Td><Badge tone={a.is_active ? "pass" : "neutral"}>{a.is_active ? "Đang dùng" : "Đã khóa"}</Badge></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={data.page} totalPages={data.total_pages} total={data.total} onChange={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}

function LogsTab() {
  const [code, setCode] = useState("");
  const [eventType, setEventType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const params = {
    student_code: submitted ?? "",
    event_type: eventType,
    from: from ? `${from}T00:00:00` : "",
    to: to ? `${to}T23:59:59.999` : "",
    page,
    limit: 20,
  };
  const query = useQuery({ queryKey: ["learning-logs", params], queryFn: () => listLearningLogs(params), enabled: !!submitted, placeholderData: keepPreviousData });
  const data = query.data;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSubmitted(code.trim() || null);
  };

  return (
    <>
      <form onSubmit={onSubmit} className="mb-5 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Input label="Mã sinh viên" value={code} onChange={(e) => setCode(e.target.value)} />
        <Select label="Loại sự kiện" value={eventType} onChange={(e) => { setEventType(e.target.value); setPage(1); }}>
          <option value="">Tất cả</option>
          {Object.entries(EVENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Input label="Từ ngày" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
        <Input label="Đến ngày" type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
        <Button type="submit">Xem nhật ký</Button>
      </form>
      {!submitted ? (
        <div className="rounded-sm border border-dashed border-rule-strong bg-sheet/70 px-4 py-12 text-center text-muted">Nhập mã sinh viên để xem nhật ký học tập.</div>
      ) : (
        <QueryState query={query} empty={data?.items.length === 0} emptyText="Không có sự kiện nào trong khoảng thời gian này.">
          {data && (
            <>
              <Table>
                <thead><tr><Th>Thời gian</Th><Th>Sự kiện</Th><Th>Học kỳ</Th><Th>Chi tiết</Th></tr></thead>
                <tbody>
                  {data.items.map((l) => (
                    <tr key={l._id}>
                      <Td className="whitespace-nowrap tabular-nums">{formatDateTime(l.timestamp)}</Td>
                      <Td>{EVENT_LABEL[l.event_type] ?? l.event_type}</Td>
                      <Td>{l.semester ?? "–"}</Td>
                      <Td className="text-xs text-muted">
                        {Object.entries(l.metadata ?? {}).filter(([, v]) => typeof v !== "object").slice(0, 4).map(([k, v]) => `${k}: ${v}`).join(", ")}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination page={data.page} totalPages={data.total_pages} total={data.total} onChange={setPage} />
            </>
          )}
        </QueryState>
      )}
    </>
  );
}

export function Accounts() {
  const [tab, setTab] = useState<"accounts" | "logs">("accounts");
  const tabs = [["accounts", "Tài khoản"], ["logs", "Nhật ký học tập"]] as const;
  return (
    <section>
      <PageHeader title="Tài khoản và nhật ký" />
      <div role="tablist" className="mb-6 flex gap-1 border-b border-rule-strong">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === key ? "border-bluink text-bluink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "accounts" ? <AccountsTab /> : <LogsTab />}
    </section>
  );
}
