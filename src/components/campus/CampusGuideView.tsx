import Link from "next/link";
import {
  ArrowUpRight,
  Bus,
  Car,
  Clock,
  Coffee,
  Compass,
  DoorOpen,
  HeartPulse,
  HelpCircle,
  Mail,
  MapPin,
  Mic2,
  Phone,
  Plane,
  Train,
} from "lucide-react";
import { InstagramIcon } from "@/components/graphics";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card, EmailAddress } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { scheduleData } from "@/data/schedule";
import { visitData, type TravelBlock } from "@/data/visit";
import { buildBreadcrumbJsonLd } from "@/lib/seo";

function TravelIcon({ mode }: { mode: TravelBlock["mode"] }) {
  switch (mode) {
    case "rail":
      return <Train className="h-5 w-5 text-[var(--blue-text)]" aria-hidden="true" />;
    case "air":
      return <Plane className="h-5 w-5 text-[var(--magenta-text)]" aria-hidden="true" />;
    case "bus":
      return <Bus className="h-5 w-5 text-[var(--teal)]" aria-hidden="true" />;
  }
}

export interface CampusGuideViewProps {
  canonicalPath: "/campus" | "/visit";
}

export function CampusGuideView({ canonicalPath }: CampusGuideViewProps) {
  const venueGroups = Array.from(
    scheduleData.reduce((map, slot) => {
      if (!slot.venue) return map;
      const list = map.get(slot.venue) ?? [];
      list.push({ title: slot.title, day: slot.day, time: slot.timeDisplay });
      map.set(slot.venue, list);
      return map;
    }, new Map<string, { title: string; day: number; time: string }[]>())
  );

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Campus Guide", path: canonicalPath },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-14 px-4 sm:px-8">
          <section className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-3xl">
              <Badge tone="teal">Campus &amp; Travel Guide</Badge>
              <h1 className="text-display-lg mt-4 text-[var(--text)]">
                Navigate {siteConfig.college}
              </h1>
              <p className="mt-3 text-base text-[var(--text-muted)] sm:text-lg">
                {siteConfig.venueFull}. Stages, registration check-in, and campus help centres for{" "}
                {siteConfig.name} 2027 ({siteConfig.dates.display}).
              </p>
            </div>
            <a
              href={visitData.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-semibold text-[var(--cream)] shadow-[var(--shadow-1)] hover:opacity-95"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>Open in Google Maps</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </section>

          {/* Essential Campus Desks */}
          <section aria-labelledby="campus-desks-heading" className="grid gap-5 md:grid-cols-3">
            <Card className="p-6">
              <div className="flex items-center gap-2 text-[var(--magenta-text)]">
                <DoorOpen className="h-5 w-5" aria-hidden="true" />
                <h2
                  id="campus-desks-heading"
                  className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]"
                >
                  Registration &amp; Check-in
                </h2>
              </div>
              <p className="mt-3 text-sm text-[var(--text-muted)]">
                {visitData.gateDetails ??
                  "Day 1 Registration & Check-in runs from 08:30 – 10:00 AM at the College Entrance. Carry your valid college ID card."}
              </p>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-2 text-[var(--blue-text)]">
                <Clock className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                  Enquiry Hours &amp; Help Desk
                </h2>
              </div>
              <p className="mt-3 text-sm text-[var(--text-muted)]">
                {visitData.enquiryHours ??
                  "Student volunteers at the Help Desk assist visiting teams from check-in through Day 2 Valedictory."}
              </p>
            </Card>

            <Card className="bg-[var(--bg-alt)] p-6">
              <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                Official Helpline
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-[var(--blue-text)]" aria-hidden="true" />
                  <a
                    href={siteConfig.contact.enquiryPhone.tel}
                    className="font-semibold text-[var(--text)] hover:underline"
                  >
                    {siteConfig.contact.enquiryPhone.display}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-[var(--magenta-text)]" aria-hidden="true" />
                  <EmailAddress className="font-semibold text-[var(--text)]" />
                </li>
                <li className="flex items-center gap-2">
                  <InstagramIcon className="h-4 w-4 shrink-0 text-[var(--violet-text)]" />
                  <a
                    href={siteConfig.contact.instagram.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[var(--text)] hover:underline"
                  >
                    {siteConfig.contact.instagram.handle}
                  </a>
                </li>
              </ul>
            </Card>
          </section>

          {/* Competition & Proshow Venues across Campus */}
          <section aria-labelledby="venues-heading">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--blue-text)] uppercase">
                  Confirmed Stage Directory
                </p>
                <h2 id="venues-heading" className="text-display-md mt-1 text-[var(--text)]">
                  Campus Auditorium &amp; Hall Map
                </h2>
              </div>
              <Link
                href="/schedule"
                className="text-sm font-bold text-[var(--blue-text)] hover:underline"
              >
                View full 2-day timetable →
              </Link>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {venueGroups.map(([venue, items]) => (
                <Card key={venue} className="flex flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="ink">{venue}</Badge>
                    <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)]">
                      {items.length} {items.length === 1 ? "slot" : "slots"}
                    </span>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-sm text-[var(--text)]">
                    {items.slice(0, 4).map((item, idx) => (
                      <li key={idx} className="flex justify-between gap-2 text-xs">
                        <span className="font-semibold">{item.title}</span>
                        <span className="shrink-0 font-[family-name:var(--font-mono)] text-[var(--text-muted)]">
                          D{item.day} · {item.time}
                        </span>
                      </li>
                    ))}
                    {items.length > 4 ? (
                      <li className="text-xs font-semibold text-[var(--blue-text)]">
                        + {items.length - 4} more on schedule
                      </li>
                    ) : null}
                  </ul>
                </Card>
              ))}
            </div>
          </section>

          {/* Campus Visitor Amenities */}
          <section aria-labelledby="amenities-heading">
            <h2 id="amenities-heading" className="text-display-md text-[var(--text)]">
              Campus Facilities &amp; Visitor Guidelines
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Card className="p-5">
                <div className="flex items-center gap-2 text-[var(--magenta-text)]">
                  <Mic2 className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                    Main Stage &amp; Proshow Venue
                  </h3>
                </div>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Evening celebrations—Day 1 DJ / Concert (07:00 PM) and Day 2 Valedictory Ceremony
                  (05:00 PM)—take place on the Main Stage.
                </p>
              </Card>

              <Card className="p-5">
                <div className="flex items-center gap-2 text-[var(--blue-text)]">
                  <HelpCircle className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                    Help Desk &amp; Directions
                  </h3>
                </div>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Check-in and participant support desks open near the College Entrance from 08:30 AM.
                  Volunteers guide participants between auditoriums and seminar halls.
                </p>
              </Card>

              <Card className="p-5">
                <div className="flex items-center gap-2 text-[var(--teal)]">
                  <Coffee className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                    Food Stalls &amp; Refreshments
                  </h3>
                </div>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Designated campus refreshment counters and drinking water points are marked on-site
                  along the auditorium walkways during festival hours.
                </p>
              </Card>

              <Card className="p-5">
                <div className="flex items-center gap-2 text-[var(--violet-text)]">
                  <Car className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                    Parking &amp; Entry Gate
                  </h3>
                </div>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Follow campus security instructions at the College Entrance gate for visitor and
                  bus parking bays. Valid college ID is mandatory for entry.
                </p>
              </Card>

              <Card className="p-5">
                <div className="flex items-center gap-2 text-[var(--orange)]">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                    Restrooms &amp; Green Rooms
                  </h3>
                </div>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Restrooms are located adjacent to every academic block and auditorium; backstage
                  prep areas are assigned by stage coordinators upon reporting.
                </p>
              </Card>

              <Card className="p-5">
                <div className="flex items-center gap-2 text-[var(--red)]">
                  <HeartPulse className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                    Medical Assistance
                  </h3>
                </div>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  On-campus first-aid support is reachable immediately through the nearest venue
                  coordinator or the official helpline ({siteConfig.contact.enquiryPhone.display}).
                </p>
              </Card>
            </div>
          </section>

          {/* Travel & Reaching Madurai */}
          <section aria-labelledby="travel-heading">
            <h2 id="travel-heading" className="text-display-md text-[var(--text)]">
              Reaching Madurai &amp; {siteConfig.collegeShort}
            </h2>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {visitData.travel.map((block) => (
                <Card key={block.mode} className="p-6">
                  <div className="flex items-center gap-2.5">
                    <TravelIcon mode={block.mode} />
                    <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                      {block.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
                    {block.details ??
                      "Confirmed transit directions and shuttle notes will be updated by the hospitality team."}
                  </p>
                </Card>
              ))}
            </div>
            {visitData.nearbyStayNote ? (
              <Card className="mt-5 bg-[var(--bg-alt)] p-5">
                <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--text)]">
                  Accommodation &amp; Stay
                </h3>
                <p className="mt-1 text-sm text-[var(--text-muted)]">{visitData.nearbyStayNote}</p>
              </Card>
            ) : null}
          </section>
        </div>
      </main>
    </>
  );
}
