import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, helperText, error, id, className, required, ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const describedBy =
    [error ? errorId : null, helperText ? helperId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={inputId}
        className="text-sm font-semibold text-[var(--text)]"
      >
        {label}
        {required ? (
          <span className="ml-1 text-[var(--red)]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <input
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          "min-h-11 w-full rounded-[var(--radius-md)] border bg-[var(--raised)] px-4 py-2.5 text-base text-[var(--cream)] caret-[var(--gold)] placeholder:text-[var(--stone)]",
          "transition-colors duration-[var(--dur-1)]",
          "disabled:cursor-not-allowed disabled:bg-[var(--surface)] disabled:opacity-60",
          error
            ? "border-[var(--red)] ring-1 ring-[var(--red)]"
            : "border-[var(--border-strong)] hover:border-[var(--ivory)]/75"
        )}
        {...props}
      />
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
