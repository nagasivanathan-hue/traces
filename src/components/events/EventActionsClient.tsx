"use client";

import { Bookmark, BookmarkCheck, CalendarPlus } from "lucide-react";
import { Button, useToast } from "@/components/ui";
import type { EventItem } from "@/data/events";
import { buildSingleEventIcs, downloadIcsFile } from "@/lib/ics";
import { useShortlist } from "@/lib/useShortlist";

export function EventActionsClient({ event }: { event: EventItem }) {
  const { pushToast } = useToast();
  const { savedSlugs, toggleSlug } = useShortlist();

  const isSaved = savedSlugs.includes(event.slug);

  const toggleSave = () => {
    const added = toggleSlug(event.slug);
    pushToast(
      added ? `Saved "${event.title}" to My Events` : `Removed "${event.title}" from My Events`,
      added ? "success" : "info"
    );
  };

  const handleDownloadIcs = () => {
    const ics = buildSingleEventIcs(event);
    downloadIcsFile(`${event.slug}.ics`, ics);
    pushToast(
      `Downloaded calendar invite: ${event.slug}.ics`,
      "success"
    );
  };

  return (
    <div className="flex flex-wrap gap-3">
      <Button
        variant={isSaved ? "primary" : "secondary"}
        onClick={toggleSave}
        leftIcon={
          isSaved ? (
            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Bookmark className="h-4 w-4" aria-hidden="true" />
          )
        }
      >
        {isSaved ? "Saved in My Events" : "Save to My Events"}
      </Button>
      <Button
        variant="ghost"
        onClick={handleDownloadIcs}
        leftIcon={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}
      >
        Add to Calendar (.ics)
      </Button>
    </div>
  );
}
