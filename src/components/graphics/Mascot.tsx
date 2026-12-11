import Image from "next/image";
import {
  getMascotVariantSpec,
  MASCOT_BLUR_DATA_URL,
  mascotConfig,
  type MascotVariant,
} from "@/config/mascot";
import { cn } from "@/lib/cn";

export interface MascotProps {
  variant?: MascotVariant;
  size?: "xs" | "sm" | "md" | "lg" | "hero";
  /** Decorative uses empty alt="" so screen readers focus on surrounding copy. */
  decorative?: boolean;
  alt?: string;
  className?: string;
  priority?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<MascotProps["size"]>, string> = {
  xs: "h-8 w-8",
  sm: "h-12 w-12",
  md: "h-16 w-16",
  lg: "h-28 w-28",
  hero: "h-36 w-36 sm:h-44 sm:w-44",
};

/**
 * TRACES '27 Lion Mascot component.
 * Renders transparent owner WebP/SVG cutouts via next/image once uploaded,
 * and falls back cleanly to a warm TRACES LION crest placeholder (no 404s)
 * until /public/mascot/* assets are delivered.
 */
export function Mascot({
  variant = "head",
  size = "md",
  decorative = true,
  alt,
  className,
  priority = false,
}: MascotProps) {
  const spec = getMascotVariantSpec(variant);
  const resolvedAlt = decorative
    ? ""
    : alt ?? (mascotConfig.name ? `${mascotConfig.name} — ${mascotConfig.alt}` : mascotConfig.alt);

  if (spec.available) {
    return (
      <div
        data-mascot-variant={variant}
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center select-none",
          SIZE_CLASSES[size],
          className
        )}
      >
        <Image
          src={spec.src}
          alt={resolvedAlt}
          width={spec.width}
          height={spec.height}
          priority={priority}
          placeholder={spec.src.endsWith(".svg") ? undefined : "blur"}
          blurDataURL={spec.src.endsWith(".svg") ? undefined : MASCOT_BLUR_DATA_URL}
          sizes={
            size === "hero"
              ? "(max-width: 640px) 144px, 176px"
              : size === "lg"
                ? "112px"
                : "64px"
          }
          className="h-full w-full object-contain drop-shadow-[0_12px_28px_rgba(227,154,45,0.32)]"
        />
      </div>
    );
  }

  const moodStroke =
    spec.mood === "alert"
      ? "var(--rose)"
      : spec.mood === "cheer" || spec.mood === "champion"
        ? "var(--gold)"
        : spec.mood === "faded"
          ? "var(--stone)"
          : "var(--amber)";

  return (
    <div
      data-mascot-variant={variant}
      data-mascot-placeholder="true"
      aria-hidden={decorative ? "true" : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : resolvedAlt}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--amber)]/45 bg-[var(--surface)]/95 p-1.5 shadow-[0_12px_32px_-8px_rgba(227,154,45,0.38)] select-none",
        SIZE_CLASSES[size],
        className
      )}
    >
      <svg viewBox="0 0 120 120" fill="none" className="h-full w-full" aria-hidden="true">
        {/* Curly amber-maroon mane crown */}
        <path
          d="M60 10c11 0 21 5 28 13 9 2 16 10 17 20 5 8 4 19-2 27 1 11-5 22-15 27-6 8-17 13-28 13s-22-5-28-13c-10-5-16-16-15-27-6-8-7-19-2-27 1-10 8-18 17-20 7-8 17-13 28-13z"
          fill="var(--maroon)"
          stroke={moodStroke}
          strokeWidth="3.5"
        />
        {/* Inner mane ridges */}
        <circle
          cx="60"
          cy="61"
          r="33"
          fill="var(--amber)"
          fillOpacity="0.22"
          stroke="var(--gold)"
          strokeWidth="2"
          strokeDasharray={spec.mood === "faded" ? "5 4" : undefined}
        />
        {/* Sculpted tan-gold face shield */}
        <path
          d="M36 48c0-13 10.5-22 24-22s24 9 24 22c0 14-8.5 29-24 34-15.5-5-24-20-24-34z"
          fill="var(--cream)"
          fillOpacity="0.92"
          stroke="var(--night)"
          strokeWidth="2.2"
        />
        {/* Fierce amber eyes */}
        {spec.mood === "cheer" ? (
          <>
            <path d="M44 52c2.5-3 6-3 8.5 0" stroke="var(--night)" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M67.5 52c2.5-3 6-3 8.5 0" stroke="var(--night)" strokeWidth="2.8" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="48" cy="51" rx="4.2" ry="3" fill="var(--night)" />
            <circle cx="48.5" cy="50.5" r="1.4" fill="var(--amber)" />
            <ellipse cx="72" cy="51" rx="4.2" ry="3" fill="var(--night)" />
            <circle cx="71.5" cy="50.5" r="1.4" fill="var(--amber)" />
          </>
        )}
        {/* Dark nose + ivory tusks */}
        <path d="M55 60h10l-5 6-5-6z" fill="var(--night)" />
        <path d="M44 68c1.5 3.5 3.5 5.5 6 6-1.5-2.5-2-4.5-2-7z" fill="var(--cream)" stroke="var(--night)" strokeWidth="1.5" />
        <path d="M76 68c-1.5 3.5-3.5 5.5-6 6 1.5-2.5 2-4.5 2-7z" fill="var(--cream)" stroke="var(--night)" strokeWidth="1.5" />
        {/* Expression mouth / roar curve */}
        {spec.mood === "cheer" || spec.mood === "champion" ? (
          <path d="M51 71c3 4 15 4 18 0" stroke="var(--maroon)" strokeWidth="2.6" strokeLinecap="round" />
        ) : spec.mood === "faded" || spec.mood === "alert" ? (
          <path d="M53 73h14" stroke="var(--maroon)" strokeWidth="2.4" strokeLinecap="round" />
        ) : (
          <path d="M53 71.5c3.5 2.5 10.5 2.5 14 0" stroke="var(--maroon)" strokeWidth="2.4" strokeLinecap="round" />
        )}
        {/* Maroon collar band */}
        <path d="M41 88c6 4.5 12 6.5 19 6.5s13-2 19-6.5" stroke="var(--maroon-bright)" strokeWidth="5" strokeLinecap="round" />
      </svg>
    </div>
  );
}
