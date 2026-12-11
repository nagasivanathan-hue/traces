"use client";

import dynamic from "next/dynamic";

const LazyPawTraceField = dynamic(
  () => import("./PawTraceField").then((m) => m.PawTraceField),
  { ssr: false }
);

export function PawTraceGate() {
  return <LazyPawTraceField />;
}
