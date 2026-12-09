"use client";

import { CalendarPlus } from "lucide-react";
import { Button, useToast } from "@/components/ui";
import { buildFestivalIcs, downloadIcsFile } from "@/lib/ics";

export interface AddFestivalCalendarButtonProps {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function AddFestivalCalendarButton({
  variant = "secondary",
  size = "md",
  className,
}: AddFestivalCalendarButtonProps) {
  const { pushToast } = useToast();

  const handleDownload = () => {
    const ics = buildFestivalIcs();
    downloadIcsFile("traces-2027.ics", ics);
    pushToast(
      "Calendar invite downloaded: traces-2027.ics",
      "success"
    );
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleDownload}
      leftIcon={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}
      className={className}
    >
      Add to Calendar (.ics)
    </Button>
  );
}
