import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { AlertCircle, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  placeholder?: string;
  helperText?: string;
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, options, placeholder, helperText, error, id, className, required, ...props },
  ref
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const helperId = `${selectId}-helper`;
  const errorId = `${selectId}-error`;
  const describedBy =
    [error ? errorId : null, helperText ? helperId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={selectId} className="text-sm font-semibold text-[var(--ink)]">
        {label}
        {required ? (
          <span className="ml-1 text-[var(--crimson)]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "min-h-11 w-full appearance-none rounded-[var(--radius-md)] border bg-[var(--surface-card)] pr-10 pl-4 py-2.5 text-base text-[var(--ink)]",
            "transition-colors duration-[var(--dur-1)]",
            "disabled:cursor-not-allowed disabled:bg-[var(--paper)] disabled:opacity-60",
            error
              ? "border-[var(--crimson)] ring-1 ring-[var(--crimson)]"
              : "border-[var(--border-input)] hover:border-[var(--ink)]/50"
          )}
          {...props}
        >
          {placeholder ? <option value="">{placeholder}</option> : null}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
        />
      </div>
      {error ? (
        <p id={errorId} role="alert" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--crimson)]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
      {helperText ? (
        <p id={helperId} className="text-xs text-[var(--muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
