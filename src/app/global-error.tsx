"use client";

import { NIGHT_PALETTE } from "@/lib/contrast";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          backgroundColor: NIGHT_PALETTE.night,
          color: NIGHT_PALETTE.ivory,
        }}
        className="flex min-h-screen items-center justify-center p-6"
      >
        <div
          style={{
            backgroundColor: NIGHT_PALETTE.surface,
            borderColor: NIGHT_PALETTE.borderStrong,
          }}
          className="max-w-md rounded-2xl border p-8 text-center shadow-lg"
        >
          <h1 className="text-2xl font-bold">Unable to load TRACES 2027</h1>
          <p style={{ color: NIGHT_PALETTE.soft }} className="mt-2 text-sm">
            Please try reloading the page.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              backgroundColor: NIGHT_PALETTE.blue,
              color: NIGHT_PALETTE.white,
            }}
            className="mt-6 min-h-11 rounded-full px-6 py-2.5 text-sm font-semibold"
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
