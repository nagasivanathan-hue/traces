"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { FeeScheduleTable } from "@/components/faq/FeeScheduleTable";
import { Accordion, Chip, EmptyState, Input } from "@/components/ui";
import { faqCategories, type FaqCategory, type FaqEntry } from "@/data/faq";

export function FaqClient({ items }: { items: FaqEntry[] }) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<"all" | FaqCategory>("all");

  const availableCategories = useMemo(
    () =>
      faqCategories.filter((cat) => items.some((item) => item.category === cat)),
    [items]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCategory !== "all" && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
      );
    });
  }, [items, query, activeCategory]);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="max-w-md">
          <Input
            label="Search FAQs"
            placeholder="Search questions (e.g. deadline, registration)…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Chip
            selected={activeCategory === "all"}
            onClick={() => setActiveCategory("all")}
          >
            All Topics
          </Chip>
          {availableCategories.map((cat) => (
            <Chip
              key={cat}
              selected={activeCategory === cat}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </Chip>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" aria-hidden="true" />}
          title="No matching questions"
          description="Try another keyword or reach out directly to the official helpline."
        />
      ) : (
        <Accordion
          items={filtered.map((item) =>
            item.id === "fee"
              ? {
                  ...item,
                  answer: (
                    <div className="space-y-3">
                      <p>{item.answer}</p>
                      <FeeScheduleTable />
                    </div>
                  ),
                }
              : item
          )}
          allowMultiple
          headingAs="h2"
          defaultOpenIds={["eligibility", "fee", "when-where", "how-to-register"]}
        />
      )}
    </div>
  );
}
