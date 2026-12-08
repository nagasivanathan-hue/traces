import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FolkBorder, HandPrint, TracesWordmark } from "@/components/graphics";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--ivory)] px-6 py-16">
      <div className="pointer-events-none fixed inset-y-0 left-0 hidden sm:block">
        <FolkBorder side="left" />
      </div>
      <div className="pointer-events-none fixed inset-y-0 right-0 hidden sm:block">
        <FolkBorder side="right" />
      </div>

      <div className="relative z-10 mx-auto max-w-xl rounded-[var(--radius-lg)] border border-[var(--ink)]/12 bg-[var(--ivory)] p-8 text-center shadow-[var(--shadow-2)] sm:p-12">
        <div className="mx-auto mb-6 w-48">
          <TracesWordmark />
        </div>
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--paper)] text-[var(--magenta-deep)]">
          <HandPrint className="h-10 w-10" />
        </div>
        <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-widest text-[var(--blue)] uppercase">
          Error 404
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">
          This trace has faded — let&apos;s get you back
        </h1>
        <p className="mt-3 text-base text-[var(--muted)]">
          The page you looked for isn&apos;t here anymore, or the URL may have a typo.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-semibold text-[var(--ivory)] shadow-[var(--shadow-1)] hover:opacity-95"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
