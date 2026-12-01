import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";

/** Bảng kẻ dòng ngang như sổ điểm: không kẻ cột, chỉ kẻ ngang. */
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-sm border border-rule-strong bg-sheet">
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export const Th = ({ className = "", ...p }: ThHTMLAttributes<HTMLTableCellElement>) => (
  <th className={`whitespace-nowrap border-b-2 border-rule-strong px-4 py-3 text-xs font-semibold text-muted ${className}`} {...p} />
);

export const Td = ({ className = "", ...p }: TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={`border-b border-rule px-4 py-3 align-middle ${className}`} {...p} />
);
