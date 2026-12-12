import Image from "next/image";
import { mascotConfig } from "@/config/mascot";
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
 * Official TRACES wordmark.
 * Defaults to /public/brand/traces-logo.png (BRAND_WORDMARK='poster').
 * Uses /public/brand/traces-wordmark-lion.png when brandWordmark='lion' and the owner cutout is supplied.
 */
export function TracesWordmark({
  variant = "color",
  brandWordmark = "poster",
  className,
  label = "TRACES",
  priority = false,
  sizes = "(max-width: 640px) 92vw, (max-width: 1024px) 640px, 768px",
}: TracesWordmarkProps) {
  const useLionAsset = brandWordmark === "lion" && mascotConfig.wordmarkLion.available;
  const src = useLionAsset ? mascotConfig.wordmarkLion.src : "/brand/traces-logo.png";
  const width = useLionAsset ? mascotConfig.wordmarkLion.width : 1024;
  const height = useLionAsset ? mascotConfig.wordmarkLion.height : 341;

  return (
    <Image
      src={src}
      alt={label}
      width={width}
      height={height}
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
