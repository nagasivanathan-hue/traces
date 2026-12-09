"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { HandPrint } from "@/components/graphics";
import { Button } from "@/components/ui";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("TRACES route error:", error.digest ?? "unknown");
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-6 py-16">
      <div className="max-w-md rounded-[var(--radius-lg)] border border-[var(--red)]/45 bg-[var(--surface-card)] p-8 text-center shadow-[var(--shadow-3)]">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--crimson-tint)] text-[var(--red)]">
          <HandPrint className="h-8 w-8" />
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
          Something smudged on this page
        </h1>
        <p className="mt-2 text-sm text-[var(--text-body)]">
          We hit an unexpected issue while loading this section. Try refreshing below.
        </p>
        <div className="mt-6 flex justify-center">
          <Button onClick={reset} leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}>
            Try again
          </Button>
        </div>
      </div>
    </main>
  );
}
