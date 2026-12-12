import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";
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
        className="inline-flex min-h-11 cursor-pointer items-start gap-3 py-1.5 text-sm text-[var(--soft)]"
      >
        <input
          ref={ref}
          id={checkboxId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "mt-0.5 h-5 w-5 shrink-0 rounded border-[var(--border-strong)] bg-[var(--raised)] accent-[var(--magenta)]",
            "disabled:cursor-not-allowed disabled:opacity-60"
          )}
          {...props}
        />
        <span className="leading-snug">{label}</span>
      </label>
      {error ? (
        <p id={errorId} role="alert" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--red)]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
      {helperText ? (
        <p id={helperId} className="text-xs text-[var(--dim)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
