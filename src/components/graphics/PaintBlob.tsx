import { BookOpen, Drama, Music, Palette, Star } from "lucide-react";
import { cn } from "@/lib/cn";
import type { CategoryConfig } from "@/config/site";

export interface PaintBlobProps {
  colorToken: CategoryConfig["colorToken"];
  iconName: CategoryConfig["iconName"];
  size?: "sm" | "md" | "lg";
  className?: string;
}

const TOKEN_CSS_VAR: Record<CategoryConfig["colorToken"], string> = {
  magenta: "var(--magenta)",
  orange: "var(--orange)",
  blue: "var(--blue)",
  teal: "var(--teal)",
  purple: "var(--purple)",
};

function renderCategoryIcon(iconName: CategoryConfig["iconName"], iconClass: string) {
  switch (iconName) {
    case "music":
      return <Music className={iconClass} aria-hidden="true" />;
    case "drama":
      return <Drama className={iconClass} aria-hidden="true" />;
    case "palette":
      return <Palette className={iconClass} aria-hidden="true" />;
    case "book-open":
      return <BookOpen className={iconClass} aria-hidden="true" />;
    case "star":
      return <Star className={iconClass} aria-hidden="true" />;
  }
}

const SIZE_MAP = {
  sm: { box: "h-14 w-14", icon: "h-6 w-6" },
  md: { box: "h-20 w-20", icon: "h-9 w-9" },
  lg: { box: "h-24 w-24", icon: "h-11 w-11" },
};

/**
 * Watercolour splash blob SVG paired with a crisp Lucide category icon.
 */
export function PaintBlob({
  colorToken,
  iconName,
  size = "md",
  className,
}: PaintBlobProps) {
  const fill = TOKEN_CSS_VAR[colorToken];
  const dims = SIZE_MAP[size];

  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        dims.box,
        className
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="absolute inset-0 h-full w-full drop-shadow-sm"
      >
        {/* Outer splatter dots */}
        <circle cx="16" cy="24" r="4" fill={fill} opacity="0.65" />
        <circle cx="104" cy="28" r="3" fill={fill} opacity="0.7" />
        <circle cx="102" cy="98" r="4.5" fill={fill} opacity="0.6" />
        <circle cx="20" cy="96" r="2.5" fill={fill} opacity="0.75" />
        {/* Organic watercolour wash */}
        <path
          d="M58 12 C79 10 101 23 106 44 C111 66 102 95 81 105 C60 115 31 107 18 89 C5 71 10 41 25 26 C36 15 46 13 58 12 Z"
          fill={fill}
          opacity="0.92"
        />
        <path
          d="M42 22 C62 16 88 26 95 48 C101 68 89 92 67 98 C45 104 24 89 21 67 C18 46 27 27 42 22 Z"
          fill={fill}
        />
      </svg>
      <span
        className={cn(
          "relative z-10",
          colorToken === "orange" || colorToken === "teal" || colorToken === "magenta"
            ? "text-[var(--night)]"
            : "text-[var(--ivory)]"
        )}
      >
        {renderCategoryIcon(iconName, dims.icon)}
      </span>
    </div>
  );
}
