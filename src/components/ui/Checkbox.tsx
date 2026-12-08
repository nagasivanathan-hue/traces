import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode;
  helperText?: string;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, helperText, error, id, className, ...props },
  ref
) {
  const generatedId = useId();
  const checkboxId = id ?? generatedId;
  const helperId = `${checkboxId}-helper`;
  const errorId = `${checkboxId}-error`;
  const describedBy =
    [error ? errorId : null, helperText ? helperId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label
        htmlFor={checkboxId}
        className="inline-flex min-h-11 cursor-pointer items-start gap-3 py-1.5 text-sm text-[var(--ink)]"
      >
        <input
          ref={ref}
          id={checkboxId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "mt-0.5 h-5 w-5 shrink-0 rounded border-[var(--ink)]/35 accent-[var(--blue)]",
            "disabled:cursor-not-allowed disabled:opacity-60"
          )}
          {...props}
        />
        <span className="leading-snug">{label}</span>
      </label>
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-semibold text-[var(--crimson-deep)]">
          {error}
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
