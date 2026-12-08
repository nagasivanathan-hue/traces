import type { SVGProps } from "react";

export interface HandPrintProps extends SVGProps<SVGSVGElement> {
  decorative?: boolean;
  label?: string;
}

/**
 * Reusable handprint glyph representing "the traces we leave behind".
 * Used in TracesWordmark's triangle A, favicon, cursor stamps, and My Trace cards.
 */
export function HandPrint({
  decorative = true,
  label = "TRACES handprint",
  className,
  ...props
}: HandPrintProps) {
  return (
    <svg
      viewBox="0 0 100 116"
      fill="currentColor"
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      className={className}
      {...props}
    >
      {/* Thumb (left) */}
      <path d="M19 63c-4.5-3.2-9.5-1.4-11.1 2.9-1.5 4 1.1 8.5 5.6 11.4 5.5 3.6 10.6 7.9 14.3 11.4 3.5 3.3 8.1 1.6 8.3-3.1.2-5.4-1.2-11.2-4.8-14.6-4.2-3.9-8.1-5.1-12.3-8z" />
      {/* Index finger */}
      <path d="M27.5 18.5c-3.8.6-6.2 4.3-5.3 8.7l6.4 31.2c.8 3.9 4.3 6.1 7.9 5.3 3.7-.8 5.8-4.4 5-8.5l-6.1-31.3c-.8-4.2-4.2-6-7.9-5.4z" />
      {/* Middle finger */}
      <path d="M47 7c-3.9.2-6.8 3.5-6.6 7.9l1.8 36.2c.2 4.1 3.4 7 7.2 6.8 3.9-.2 6.6-3.4 6.4-7.6l-1.7-36.3c-.2-4.3-3.3-7.2-7.1-7z" />
      {/* Ring finger */}
      <path d="M66.5 13c-3.8-.5-7.2 2.2-7.8 6.5l-4.2 33.4c-.5 3.9 2.1 7.3 5.8 7.8 3.8.5 7.2-2.2 7.7-6.3l4.3-33.5c.5-4.2-2.1-7.4-5.8-7.9z" />
      {/* Pinky finger */}
      <path d="M84.2 28.8c-3.5-1.1-7.2 1-8.4 4.9L68 59.3c-1.1 3.7.8 7.3 4.3 8.4 3.5 1.1 7.2-1.1 8.3-4.8l7.9-25.7c1.2-3.8-.8-7.4-4.3-8.4z" />
      {/* Organic palm */}
      <path d="M31.2 61.5c-4.2 3.1-5.8 9.2-4.3 15.8 2.4 10.6 9.8 24.4 20.6 28.6 10.5 4.1 23.4-.3 29.8-10.7 5.6-9.1 7-21.1 3.2-29.8-3.6-8.2-13.2-11.2-23.4-11.1-9.8.1-19.6 2.6-25.9 7.2z" />
    </svg>
  );
}
