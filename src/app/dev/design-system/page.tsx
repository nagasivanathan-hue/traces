import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFeatureFlags } from "@/lib/flags";
import { DesignSystemClient } from "./DesignSystemClient";

export const metadata: Metadata = {
  title: "Design System Style Guide",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignSystemPage() {
  const flags = getFeatureFlags();
  if (!flags.designSystem) {
    notFound();
  }

  return <DesignSystemClient />;
}
