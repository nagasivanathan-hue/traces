import { BRAND } from "@/config/brand";
import { cn } from "@/lib/cn";

export interface BrandWordmarkProps {
  className?: string;
  as?: "span" | "p" | "h1" | "h2";
  size?: "sm" | "md" | "lg" | "xl";
  tone?: "gold" | "ivory" | "ink";
}

const SIZE_CLASSES: Record<NonNullable<BrandWordmarkProps["size"]>, string> = {
  sm: "text-base sm:text-lg",
  md: "text-xl sm:text-2xl",
  lg: "text-2xl sm:text-3xl",
  xl: "text-4xl sm:text-5xl",
};

const TONE_CLASSES: Record<NonNullable<BrandWordmarkProps["tone"]>, string> = {
  gold: "text-[var(--gold)]",
  ivory: "text-[var(--ivory)]",
  ink: "text-[var(--ink)]",
};

export function BrandWordmark({
  className,
  as: Tag = "span",
  size = "md",
  tone = "gold",
}: BrandWordmarkProps) {
  return (
    <Tag
      className={cn(
        "font-[family-name:var(--font-brand-italic)] italic font-bold tracking-tight",
        SIZE_CLASSES[size],
        TONE_CLASSES[tone],
        className
      )}
    >
      {BRAND.name}
    </Tag>
  );
}
