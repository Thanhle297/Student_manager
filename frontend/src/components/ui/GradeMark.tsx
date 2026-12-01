import { gradeColor } from "../../utils/grade";

/** Điểm chữ như dấu chấm bằng bút: khung nhỏ, chữ serif. */
export function GradeMark({ letter }: { letter: string }) {
  return (
    <span className={`inline-flex size-9 items-center justify-center rounded-sm border-2 font-serif text-lg font-semibold ${gradeColor(letter)}`}>
      {letter}
    </span>
  );
}
