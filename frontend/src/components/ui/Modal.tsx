import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}

/** Dùng thẻ <dialog> gốc: tự có focus trap, Esc để đóng, lớp phủ nền. */
export function Modal({ open, title, onClose, children, wide }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto ${wide ? "w-[min(44rem,calc(100%-2rem))]" : "w-[min(32rem,calc(100%-2rem))]"} rounded-sm border border-rule-strong bg-sheet p-0 text-ink shadow-xl backdrop:bg-ink/40`}
    >
      <div className="p-6">
        <h2 className="mb-4 text-xl font-semibold">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
