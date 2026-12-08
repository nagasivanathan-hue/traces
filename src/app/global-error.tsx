"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#FBF9F4] p-6 text-[#141A3C]">
        <div className="max-w-md rounded-2xl border border-[#141A3C]/15 bg-white p-8 text-center shadow-lg">
          <h1 className="text-2xl font-bold">Unable to load TRACES 2027</h1>
          <p className="mt-2 text-sm text-[#5B607A]">
            Please try reloading the page.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 min-h-11 rounded-full bg-[#1D2DBA] px-6 py-2.5 text-sm font-semibold text-white"
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
