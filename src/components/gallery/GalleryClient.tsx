"use client";

import { useMemo, useState } from "react";
import { Badge, Card, Chip, Dialog } from "@/components/ui";
import type { GalleryCategory, GalleryItem } from "@/data/gallery";

const CATEGORY_LABELS: Record<GalleryCategory, string> = {
  "previous-editions": "Previous Editions",
  stage: "Stage Performances",
  "fine-arts": "Fine Arts",
  dance: "Dance",
  music: "Music",
  "behind-the-scenes": "Behind the Scenes",
  aftermovies: "Aftermovies",
};

export function GalleryClient({ items }: { items: GalleryItem[] }) {
  const [category, setCategory] = useState<"all" | GalleryCategory>("all");
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  const categories = useMemo(
    () =>
      (Object.keys(CATEGORY_LABELS) as GalleryCategory[]).filter((cat) =>
        items.some((item) => item.category === cat)
      ),
    [items]
  );

  const filtered = useMemo(
    () =>
      category === "all"
        ? items
        : items.filter((item) => item.category === category),
    [items, category]
  );

  return (
    <div className="space-y-6">
      {categories.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <Chip selected={category === "all"} onClick={() => setCategory("all")}>
            All Moments
          </Chip>
          {categories.map((cat) => (
            <Chip
              key={cat}
              selected={category === cat}
              onClick={() => setCategory(cat)}
            >
              {CATEGORY_LABELS[cat]}
            </Chip>
          ))}
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((photo) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setSelected(photo)}
            className="group block text-left"
          >
            <Card interactive className="overflow-hidden p-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              {photo.caption || photo.year || photo.category ? (
                <div className="p-4">
                  {photo.category ? (
                    <Badge tone="paper" className="mb-2">
                      {CATEGORY_LABELS[photo.category]}
                    </Badge>
                  ) : null}
                  {photo.caption ? (
                    <p className="text-sm font-semibold text-[var(--text)]">{photo.caption}</p>
                  ) : null}
                  {photo.year ? (
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">{photo.year}</p>
                  ) : null}
                </div>
              ) : null}
            </Card>
          </button>
        ))}
      </div>

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.caption ?? selected?.alt ?? "Festival Moment"}
        className="max-w-3xl"
      >
        {selected ? (
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selected.src}
              alt={selected.alt}
              width={selected.width}
              height={selected.height}
              className="max-h-[70vh] w-full rounded-[var(--radius-md)] object-contain"
            />
            {selected.year ? (
              <p className="mt-3 text-xs font-semibold text-[var(--text-muted)]">
                Edition: {selected.year}
              </p>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
