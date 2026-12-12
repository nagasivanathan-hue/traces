import Image from "next/image";
import { cn } from "@/lib/cn";

export interface TracesWordmarkProps {
  variant?: "color" | "mono" | "reversed";
  brandWordmark?: "poster" | "lion";
  className?: string;
  textured?: boolean;
  label?: string;
  priority?: boolean;
  sizes?: string;
}

/**
 * Official transparent TRACES wordmark (/public/brand/traces-logo.png).
 */
export function TracesWordmark({
  variant = "color",
  className,
  label = "TRACES",
  priority = false,
  sizes = "(max-width: 640px) 92vw, (max-width: 1024px) 640px, 768px",
}: TracesWordmarkProps) {
  return (
    <Image
      src="/brand/traces-logo.png"
      alt={label}
      width={1024}
      height={341}
      priority={priority}
      sizes={sizes}
      className={cn(
        "h-auto w-full select-none object-contain",
        variant === "mono" && "grayscale contrast-150",
        variant === "reversed" && "brightness-0 invert",
        className
      )}
    />
  );
}
