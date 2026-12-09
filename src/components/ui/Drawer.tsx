"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  side?: "left" | "right";
  children: ReactNode;
  className?: string;
}

export function Drawer({
  open,
  onClose,
  title,
  side = "right",
  children,
  className,
}: DrawerProps) {
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[var(--z-drawer)] flex"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[var(--ink)]/55 backdrop-blur-xs"
      />
      <aside
        className={cn(
          "relative z-10 flex h-full w-full max-w-sm flex-col bg-[var(--ivory)] p-6 shadow-[var(--shadow-4)]",
          side === "right" ? "ml-auto border-l border-[var(--ink)]/15" : "mr-auto border-r border-[var(--ink)]/15",
          className
        )}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[var(--ink)]/10 pb-4">
          <h2
            id={titleId}
            className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--ink)]"
          >
            {title}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--ink)]/15 text-[var(--ink)] hover:bg-[var(--paper)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-5 flex-1 overflow-y-auto">{children}</div>
      </aside>
    </div>,
    document.body
  );
}
