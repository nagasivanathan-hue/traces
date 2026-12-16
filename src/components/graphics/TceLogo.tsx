import Image from "next/image";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";

export interface TceLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  surface?: "pill" | "plain";
  priority?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<TceLogoProps["size"]>, string> = {
  sm: "h-7 w-auto",
  md: "h-9 w-auto",
  lg: "h-12 w-auto",
};

export function TceLogo({
  className,
  size = "md",
  surface = "pill",
  priority = false,
}: TceLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        surface === "pill" &&
          "rounded-[var(--radius-md)] border border-[var(--ivory)]/35 bg-white/95 px-2 py-1 shadow-[var(--shadow-1)]",
        className
      )}
    >
      <Image
        src={siteConfig.logos.tce}
        alt={`${BRAND.college} (${BRAND.collegeShort}) official logo`}
        width={1024}
        height={338}
        priority={priority}
        sizes="(max-width: 640px) 120px, 180px"
        className={cn("object-contain select-none", SIZE_CLASSES[size])}
      />
    </span>
  );
}
