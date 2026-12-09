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
    "group relative overflow-hidden bg-[linear-gradient(135deg,#FF2D9B,#FF8A1F,#FFC62E)] text-[var(--night)] font-extrabold shadow-[var(--glow-magenta)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 disabled:bg-[var(--raised)] disabled:bg-none disabled:text-[var(--text-muted)] disabled:shadow-none disabled:opacity-100",
  secondary:
    "border-[1.5px] border-[var(--ivory)]/60 bg-transparent text-[var(--ivory)] hover:border-[var(--gold)] hover:bg-[var(--raised)] hover:text-[var(--gold)] active:bg-[var(--raised)]/80 disabled:border-[var(--border-soft)] disabled:text-[var(--text-muted)] disabled:opacity-100",
  ghost:
    "bg-transparent text-[var(--soft)] hover:bg-[var(--raised)] hover:text-[var(--ivory)] active:bg-[var(--raised)]/80",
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
