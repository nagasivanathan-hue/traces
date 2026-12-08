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
    "group relative overflow-hidden bg-gradient-to-r from-[var(--blue)] via-[var(--magenta-deep)] to-[var(--blue)] text-[var(--ivory)] shadow-[var(--shadow-2)] hover:shadow-[var(--shadow-3)] active:scale-[0.98]",
  secondary:
    "border-2 border-[var(--ink)] bg-transparent text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--ivory)] active:scale-[0.98]",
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
            className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100 motion-safe:group-hover:animate-[sheen-sweep_700ms_ease-out]"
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
