"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  defaultTabId?: string;
  onTabChange?: (tabId: string) => void;
  ariaLabel?: string;
  className?: string;
}

export function Tabs({
  items,
  defaultTabId,
  onTabChange,
  ariaLabel = "Tabs",
  className,
}: TabsProps) {
  const uid = useId();
  const [activeId, setActiveId] = useState(defaultTabId ?? items[0]?.id ?? "");

  const selectTab = (id: string) => {
    setActiveId(id);
    onTabChange?.(id);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const enabledItems = items.filter((t) => !t.disabled);
    if (enabledItems.length === 0) return;

    let targetIndex = -1;
    if (e.key === "ArrowRight") {
      targetIndex = (index + 1) % items.length;
    } else if (e.key === "ArrowLeft") {
      targetIndex = (index - 1 + items.length) % items.length;
    } else if (e.key === "Home") {
      targetIndex = 0;
    } else if (e.key === "End") {
      targetIndex = items.length - 1;
    }

    if (targetIndex !== -1) {
      e.preventDefault();
      const target = items[targetIndex];
      if (target && !target.disabled) {
        selectTab(target.id);
        document.getElementById(`${uid}-tab-${target.id}`)?.focus();
      }
    }
  };

  return (
    <div className={cn("w-full", className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="inline-flex flex-wrap gap-2 rounded-[var(--radius-pill)] border border-[var(--border-soft)] bg-[var(--bg-alt)] p-1.5"
      >
        {items.map((tab, idx) => {
          const selected = tab.id === activeId;
          return (
            <button
              key={tab.id}
              id={`${uid}-tab-${tab.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`${uid}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              disabled={tab.disabled}
              onClick={() => selectTab(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                "min-h-11 rounded-[var(--radius-pill)] px-5 py-2 text-sm font-semibold transition-all duration-[var(--dur-1)]",
                "disabled:cursor-not-allowed disabled:opacity-40",
                selected
                  ? "border-b-2 border-[var(--gold)] bg-[var(--raised)] text-[var(--ivory)] shadow-[var(--shadow-1)]"
                  : "text-[var(--soft)] hover:bg-[var(--surface)] hover:text-[var(--ivory)]"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {items.map((tab) => {
        const selected = tab.id === activeId;
        return (
          <div
            key={tab.id}
            id={`${uid}-panel-${tab.id}`}
            role="tabpanel"
            aria-labelledby={`${uid}-tab-${tab.id}`}
            hidden={!selected}
            className="mt-4"
          >
            {selected ? tab.content : null}
          </div>
        );
      })}
    </div>
  );
}
