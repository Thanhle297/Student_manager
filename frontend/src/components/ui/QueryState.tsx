import type { ReactNode } from "react";
import { parseError } from "../../services/api";
import { Button } from "./Button";
import { Spinner } from "./Spinner";

interface Props {
  query: { isLoading: boolean; isError: boolean; error: unknown; refetch: () => unknown; isFetching?: boolean };
  /** true khi dữ liệu đã tải xong nhưng không có dòng nào. */
  empty?: boolean;
  emptyText?: string;
  children: ReactNode;
}

/** Trạng thái tải, lỗi, rỗng thống nhất cho mọi khối dữ liệu. */
export function QueryState({ query, empty, emptyText = "Không có dữ liệu phù hợp.", children }: Props) {
  if (query.isLoading) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-muted">
        <Spinner /> Đang tải dữ liệu
      </div>
    );
  }
  if (query.isError) {
    const err = parseError(query.error);
    return (
      <div role="alert" className="rounded-sm border border-redink/40 bg-redink-soft p-5">
        <p className="font-medium text-redink">{err.status === 403 ? "Bạn không có quyền xem nội dung này" : "Không tải được dữ liệu"}</p>
        <p className="mt-1 text-sm">{err.message}</p>
        {err.status !== 403 && err.status !== 404 && (
          <Button variant="secondary" className="mt-3" onClick={() => query.refetch()}>
            Thử lại
          </Button>
        )}
      </div>
    );
  }
  if (empty) {
    return <div className="rounded-sm border border-dashed border-rule-strong bg-sheet/70 px-4 py-12 text-center text-muted">{emptyText}</div>;
  }
  return <>{children}</>;
}
