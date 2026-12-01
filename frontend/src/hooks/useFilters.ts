import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

/** Bộ lọc lưu trên query string để tải lại trang hoặc chia sẻ link vẫn giữ nguyên. */
export function useFilters() {
  const [params, setParams] = useSearchParams();
  const get = (key: string) => params.get(key) ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const set = useCallback(
    (patch: Record<string, string | number>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v === "" || v === undefined) next.delete(k);
            else next.set(k, String(v));
          }
          // Đổi bộ lọc thì quay về trang 1, trừ khi chính là đổi trang.
          if (!("page" in patch)) next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  return { get, page, set };
}
