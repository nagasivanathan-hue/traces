"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "min-h-11 px-4 py-2 text-sm gap-2",
  md: "min-h-11 px-6 py-2.5 text-base gap-2.5",
  lg: "min-h-12 px-8 py-3.5 text-lg gap-3",
};

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "group relative overflow-hidden bg-[var(--magenta-deep)] text-white shadow-[var(--shadow-magenta)] hover:bg-[var(--magenta-press)] active:brightness-95 disabled:bg-[var(--magenta-tint)] disabled:text-[var(--muted)] disabled:shadow-none disabled:opacity-100",
  secondary:
    "border-[1.5px] border-[var(--blue)] bg-transparent text-[var(--blue)] hover:bg-[var(--blue-tint)] active:bg-[var(--blue-tint)]/80 disabled:border-[var(--muted)]/35 disabled:text-[var(--muted)] disabled:opacity-100",
  ghost:
    "bg-transparent text-[var(--ink)] hover:bg-[var(--paper)] active:bg-[var(--paper)]/80",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      className,
      children,
      type = "button",
      ...props
    },
    ref
  ) {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          "inline-flex items-center justify-center rounded-[var(--radius-pill)] font-semibold tracking-tight transition-all duration-[var(--dur-2)] ease-[var(--ease-standard)]",
          "disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
          SIZE_CLASSES[size],
          VARIANT_CLASSES[variant],
          className
        )}
        {...props}
      >
        {variant === "primary" && !isDisabled && (
          <span
            aria-hidden="true"
            style={{ backgroundImage: "var(--gradient-sunrise)" }}
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-20"
          />
        )}
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          leftIcon
        )}
        <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
        {!loading && rightIcon}
      </button>
    );
  }
);
