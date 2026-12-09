import type { ButtonHTMLAttributes, ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  children: ReactNode;
  selected?: boolean;
  onRemove?: () => void;
  tone?: "default" | "accent" | "crimson";
}

export function Chip({
  children,
  selected = false,
  onRemove,
  tone = "default",
  className,
  type = "button",
  disabled,
  ...props
}: ChipProps) {
  const toneStyles =
    tone === "crimson"
      ? "border-[var(--crimson)] bg-[var(--crimson-tint)] text-[var(--ink)]"
      : selected
        ? "border-[var(--blue)] bg-[var(--blue)] text-white"
        : tone === "accent"
          ? "border-[var(--magenta-hover)] bg-[var(--magenta-hover)] text-white"
          : "border-[var(--border)] bg-[var(--surface-card)] text-[var(--ink)] hover:border-[var(--blue)] hover:bg-[var(--blue-tint)]";

  if (onRemove) {
    return (
      <span
        className={cn(
          "inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border px-3.5 py-1.5 text-sm font-medium",
          toneStyles,
          className
        )}
      >
        <span>{children}</span>
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label="Remove"
          className="inline-flex h-6 w-6 items-center justify-center rounded-full hover:bg-black/10"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </span>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border px-4 py-1.5 text-sm font-medium transition-colors duration-[var(--dur-1)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        toneStyles,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
