"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";

export function CopyButton({
  value,
  label,
  className,
}: {
  value: string;
  label: string;
  className?: string;
}) {
  const { pushToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      pushToast(`${label} copied: ${value}`, "success");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      pushToast(`Copy manually: ${value}`, "info");
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${label}`}
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)]/25 bg-[var(--surface)] text-[var(--ivory)] transition-colors hover:border-[var(--gold)] hover:text-[var(--gold)]",
        className
      )}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-[var(--aqua)]" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      )}
    </button>
  );
}
