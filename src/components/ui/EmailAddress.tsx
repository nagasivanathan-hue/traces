"use client";

import { useSyncExternalStore } from "react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";

const noopSubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export interface EmailAddressProps {
  subject?: string;
  className?: string;
  asLink?: boolean;
}

/**
 * Assembles the official email client-side to deter simple HTML scrapers
 * while keeping the mailto link and text accessible to screen readers.
 */
export function EmailAddress({
  subject,
  className,
  asLink = true,
}: EmailAddressProps) {
  const mounted = useSyncExternalStore(
    noopSubscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const [localPart, domainPart] = siteConfig.contact.email.split("@");
  const assembled = `${localPart ?? ""}@${domainPart ?? ""}`;
  const href = subject
    ? `mailto:${assembled}?subject=${encodeURIComponent(subject)}`
    : `mailto:${assembled}`;

  if (!mounted) {
    return (
      <span className={cn("inline-block", className)} aria-label="Official email address">
        {localPart} [at] {domainPart}
      </span>
    );
  }

  if (!asLink) {
    return <span className={className}>{assembled}</span>;
  }

  return (
    <a href={href} className={cn("underline-offset-4 hover:underline", className)}>
      <span>{localPart}</span>
      <span aria-hidden="true">@</span>
      <span>{domainPart}</span>
    </a>
  );
}
