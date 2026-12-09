import { forwardRef, useId, type TextareaHTMLAttributes } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  helperText?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, helperText, error, id, className, required, rows = 4, ...props },
  ref
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const helperId = `${textareaId}-helper`;
  const errorId = `${textareaId}-error`;
  const describedBy =
    [error ? errorId : null, helperText ? helperId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={textareaId} className="text-sm font-semibold text-[var(--text)]">
        {label}
        {required ? (
          <span className="ml-1 text-[var(--red)]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          "w-full rounded-[var(--radius-md)] border bg-[var(--raised)] px-4 py-3 text-base text-[var(--ivory)] caret-[var(--gold)] placeholder:text-[var(--dim)]",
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
