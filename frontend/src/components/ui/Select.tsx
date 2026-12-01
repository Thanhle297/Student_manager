import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { fieldClass } from "./Input";

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, Props>(function Select({ label, error, children, className = "", ...rest }, ref) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <select
        ref={ref}
        id={id}
        aria-invalid={!!error}
        className={`${fieldClass} ${error ? "border-redink" : "border-rule-strong"} ${className}`}
        {...rest}
      >
        {children}
      </select>
      {error && <p className="mt-1.5 text-sm text-redink">{error}</p>}
    </div>
  );
});
