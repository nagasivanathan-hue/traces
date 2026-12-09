"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export interface AccordionItem {
  id: string;
  question: string;
  answer: ReactNode;
}

export interface AccordionProps {
  items: AccordionItem[];
  allowMultiple?: boolean;
  defaultOpenIds?: string[];
  headingAs?: "h2" | "h3";
  className?: string;
}

export function Accordion({
  items,
  allowMultiple = false,
  defaultOpenIds = [],
  headingAs = "h3",
  className,
}: AccordionProps) {
  const uid = useId();
  const [openIds, setOpenIds] = useState<string[]>(defaultOpenIds);
  const Heading = headingAs;

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const isOpen = prev.includes(id);
      if (isOpen) return prev.filter((item) => item !== id);
      return allowMultiple ? [...prev, id] : [id];
    });
  };

  return (
    <div className={cn("min-w-0 max-w-full divide-y divide-[var(--border-subtle)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface-card)]", className)}>
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        const btnId = `${uid}-btn-${item.id}`;
        const panelId = `${uid}-panel-${item.id}`;
        return (
          <div key={item.id} className="min-w-0 px-4 py-1 sm:px-6">
            <Heading>
              <button
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                className="flex min-h-12 w-full items-center justify-between gap-4 py-4 text-left font-[family-name:var(--font-display)] text-base font-bold text-[var(--ink)] sm:text-lg"
              >
                <span className="min-w-0 break-words">{item.question}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "h-5 w-5 shrink-0 text-[var(--accent,var(--blue))] transition-transform duration-[var(--dur-2)]",
                    isOpen && "rotate-180"
                  )}
                />
              </button>
            </Heading>
            <div
              id={panelId}
              role="region"
              aria-labelledby={btnId}
              hidden={!isOpen}
              className="pb-5 text-sm leading-relaxed text-[var(--muted)] sm:text-base"
            >
              {item.answer}
            </div>
          </div>
        );
      })}
    </div>
  );
}
