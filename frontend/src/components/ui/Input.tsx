import { forwardRef, useId, type InputHTMLAttributes } from "react";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const fieldClass =
  "min-h-10 w-full rounded-sm border bg-white px-3 text-sm text-ink placeholder:text-muted/70 focus:border-bluink focus:outline-none focus:ring-4 focus:ring-marker/60";

export const Input = forwardRef<HTMLInputElement, Props>(function Input({ label, error, className = "", ...rest }, ref) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        className={`${fieldClass} ${error ? "border-redink" : "border-rule-strong"} ${className}`}
        {...rest}
      />
      {error && (
        <p id={`${id}-err`} className="mt-1.5 text-sm text-redink">
          {error}
        </p>
      )}
    </div>
  );
});
