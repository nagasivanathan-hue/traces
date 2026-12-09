import Image from "next/image";
import { cn } from "@/lib/cn";

export interface TracesWordmarkProps {
  variant?: "color" | "mono" | "reversed";
  className?: string;
  textured?: boolean;
  label?: string;
  priority?: boolean;
}

/**
 * Official TRACES logo wordmark powered by /public/brand/traces-logo.png.
 */
export function TracesWordmark({
  variant = "color",
  className,
  label = "TRACES",
  priority = false,
}: TracesWordmarkProps) {
  return (
    <Image
      src="/brand/traces-logo.png"
      alt={label}
      width={1024}
      height={341}
      priority={priority}
      sizes="(max-width: 640px) 92vw, (max-width: 1024px) 720px, 768px"
      className={cn(
        "h-auto w-full select-none object-contain",
        variant === "mono" && "grayscale contrast-150",
        variant === "reversed" && "brightness-0 invert",
        className
      )}
    />
  );
}
