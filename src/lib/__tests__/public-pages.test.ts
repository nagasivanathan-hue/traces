import React from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseStaffCsvWithWhitelist } from "@/lib/team-import";
import { POST as contactPost } from "@/app/api/contact/route";
import { Countdown } from "@/components/ui/Countdown";
import { QRCard } from "@/components/ui/QRCard";
import { siteConfig } from "@/config/site";

describe("P4 public pages correctness & defects", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("keeps siteConfig.urls.rulebook strictly null when NEXT_PUBLIC_RULEBOOK_URL is unset", () => {
    if (!process.env.NEXT_PUBLIC_RULEBOOK_URL) {
      expect(siteConfig.urls.rulebook).toBeNull();
    }
    expect(String(siteConfig.urls.rulebook ?? "")).not.toContain("localhost:3000");
  });

  it("renders Countdown digits on initial SSR pass with initialNowMs and zero -- placeholders", () => {
    const now = new Date("2027-01-10T10:00:00+05:30").getTime();
    const { container } = render(
      React.createElement(Countdown, {
        targetIso: siteConfig.dates.startIso,
        endIso: siteConfig.dates.endIso,
        initialNowMs: now,
      })
    );
    expect(container.textContent).not.toContain("--");
    expect(screen.getByText("Days")).toBeInTheDocument();
  });

  it("renders QRCard empty state when value is null and static fallback link before canvas load", () => {
    const { rerender } = render(
      React.createElement(QRCard, {
        value: null,
        caption: "SCAN FOR RULEBOOK",
        emptyLabel: "Awaiting rulebook upload",
      })
    );
    expect(screen.getByText("Awaiting rulebook upload")).toBeInTheDocument();

    rerender(
      React.createElement(QRCard, {
        value: "https://traces-2027.vercel.app/events",
        caption: "SCAN FOR EVENTS",
      })
    );
    expect(screen.queryByText(/Generating QR/i)).toBeNull();
    const link = screen.getByRole("link", { name: /Open QR destination directly/i });
    expect(link).toHaveAttribute("href", "https://traces-2027.vercel.app/events");
  });

  it("parseStaffCsvWithWhitelist imports only name, designation, department, photoUrl and forces isPublic=false", () => {
    const csv = [
      "name,designation,department,photoUrl,email,mobile",
      "Dr. A. Kumar,Staff Advisor,CSE,https://example.com/a.jpg,akumar@tce.edu,9876543210",
      "Prof. B. Priya,Faculty Co-chair,ECE,javascript:alert(1),priya@tce.edu,9123456789",
    ].join("\n");

    const rows = parseStaffCsvWithWhitelist(csv, {
      name: "name",
      designation: "designation",
      department: "department",
      photoUrl: "photoUrl",
    });

    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      name: "Dr. A. Kumar",
      designation: "Staff Advisor",
      department: "CSE",
      photoUrl: "https://example.com/a.jpg",
      section: "staff",
      isPublic: false,
    });
    expect(rows[1]?.photoUrl).toBeNull();
    expect("email" in rows[0]!).toBe(false);
    expect("mobile" in rows[0]!).toBe(false);
  });

  it("POST /api/contact validates fields and returns honest mailto fallback when Resend is unconfigured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_FROM", "");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");

    const badReq = new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "127.0.0.10" },
      body: JSON.stringify({ name: "A", email: "bad", subject: "Hi", message: "short" }),
    });
    const badRes = await contactPost(badReq);
    expect(badRes.status).toBe(400);

    const okReq = new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "127.0.0.11" },
      body: JSON.stringify({
        name: "Arjun R",
        email: "arjun@example.edu",
        subject: "Contingent Question",
        message: "We are bringing 12 students from Coimbatore.",
      }),
    });
    const okRes = await contactPost(okReq);
    expect(okRes.status).toBe(200);
    const json = (await okRes.json()) as {
      delivered: boolean;
      fallbackRequired?: boolean;
      mailtoUrl: string;
    };
    expect(json.delivered).toBe(false);
    expect(json.fallbackRequired).toBe(true);
    expect(json.mailtoUrl).toContain(`mailto:${siteConfig.contact.email}`);
  });
});
