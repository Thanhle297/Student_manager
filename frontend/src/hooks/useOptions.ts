import { useQuery } from "@tanstack/react-query";
import { getOptions } from "../services/meta";

/** Danh mục khoa, khóa, học kỳ... dùng chung cho các ô lọc; ít đổi nên cache lâu. */
export function useOptions() {
  return useQuery({ queryKey: ["options"], queryFn: getOptions, staleTime: 10 * 60 * 1000 });
}
