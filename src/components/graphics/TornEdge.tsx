import { cn } from "@/lib/cn";

export interface TornEdgeProps {
  fill?: string;
  flip?: boolean;
  className?: string;
}

/**
 * Paper-tear SVG section divider between ivory and paper surfaces.
 */
export function TornEdge({
  fill = "var(--night-deep)",
  flip = false,
  className,
}: TornEdgeProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none w-full overflow-hidden leading-none select-none",
        flip && "rotate-180",
        className
      )}
    >
      <svg
        viewBox="0 0 1440 48"
        preserveAspectRatio="none"
        className="block h-6 w-full sm:h-9"
      >
        <path
          d="M0,26 L48,14 L96,30 L144,12 L192,28 L240,18 L288,34 L336,16 L384,26 L432,10 L480,32 L528,15 L576,29 L624,14 L672,33 L720,17 L768,28 L816,11 L864,31 L912,16 L960,29 L1008,13 L1056,32 L1104,18 L1152,27 L1200,12 L1248,30 L1296,15 L1344,28 L1392,16 L1440,25 L1440,48 L0,48 Z"
          fill={fill}
        />
      </svg>
    </div>
  );
}
