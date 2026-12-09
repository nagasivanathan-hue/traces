import { Mail, Phone } from "lucide-react";
import { HandPrint, TracesWordmark } from "@/components/graphics";
import { Badge, Card, EmailAddress } from "@/components/ui";
import { siteConfig } from "@/config/site";

export function MaintenanceScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--ivory)] px-4 py-16">
      <Card className="max-w-xl p-8 text-center sm:p-10">
        <div className="mx-auto mb-5 w-48">
          <TracesWordmark textured={false} />
        </div>
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--paper)] text-[var(--magenta-deep)]">
          <HandPrint className="h-8 w-8" />
        </div>
        <Badge tone="gold">Scheduled Maintenance</Badge>
        <h1 className="text-display-md mt-4 text-[var(--ink)]">
          {siteConfig.name} 2027 is refreshing right now
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
          We are making quick updates to the festival portal. Please check back shortly, or
          reach the {siteConfig.presentedBy} desk directly:
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-6 text-sm font-semibold text-[var(--ink)]">
          <a
            href={siteConfig.contact.enquiryPhone.tel}
            className="inline-flex items-center gap-2 text-[var(--blue)] hover:underline"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>{siteConfig.contact.enquiryPhone.display}</span>
          </a>
          <span className="inline-flex items-center gap-2">
            <Mail className="h-4 w-4 text-[var(--magenta-deep)]" aria-hidden="true" />
            <EmailAddress />
          </span>
        </div>
      </Card>
    </main>
  );
}
