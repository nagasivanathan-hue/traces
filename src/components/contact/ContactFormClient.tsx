"use client";

import { useState } from "react";
import Script from "next/script";
import { Mail, Send } from "lucide-react";
import { Badge, Card, Input, useToast } from "@/components/ui";
import { siteConfig } from "@/config/site";

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: string | HTMLElement,
        opts: { sitekey: string; callback: (token: string) => void }
      ) => void;
    };
  }
}

export function ContactFormClient({
  turnstileSiteKey = null,
}: {
  turnstileSiteKey?: string | null;
}) {
  const { pushToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fallbackMailto, setFallbackMailto] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFallbackMailto(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
          turnstileToken: turnstileToken || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        delivered?: boolean;
        mailtoUrl?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        pushToast(json.error || "Unable to send enquiry.", "error");
        return;
      }
      if (json.delivered) {
        pushToast("Enquiry delivered to TRACES '27 desk!", "success");
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
      } else if (json.mailtoUrl) {
        setFallbackMailto(json.mailtoUrl);
        pushToast(
          json.message || "Ready to send via your default email app.",
          "info"
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card accentVar="var(--teal)" className="space-y-4 p-6 sm:p-8">
      {turnstileSiteKey ? (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="afterInteractive"
          onLoad={() => {
            const box = document.getElementById("traces-contact-turnstile");
            if (box && window.turnstile) {
              window.turnstile.render(box, {
                sitekey: turnstileSiteKey,
                callback: (t) => setTurnstileToken(t),
              });
            }
          }}
        />
      ) : null}

      <div>
        <Badge tone="teal">Send a Message</Badge>
        <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
          Festival Enquiry Form
        </h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Questions on college contingents, event rules, or registration support? Submit below or
          open a direct email draft to {siteConfig.contact.email}.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Your Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input
            label="Reply Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <Input
          label="Subject"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g., Contingent registration query"
        />
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-[var(--text)]">
            Message <span className="text-[var(--red)]">*</span>
          </span>
          <textarea
            rows={4}
            required
            minLength={10}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--surface-card)] p-3 text-sm text-[var(--text)]"
          />
        </label>

        {turnstileSiteKey ? <div id="traces-contact-turnstile" /> : null}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-bold text-[var(--cream)] disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? "Sending..." : "Submit Enquiry"}</span>
          </button>

          {fallbackMailto ? (
            <a
              href={fallbackMailto}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--magenta-deep)] px-5 py-2 text-sm font-bold text-[var(--magenta-text)]"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Open Prepared Email App</span>
            </a>
          ) : null}
        </div>
      </form>
    </Card>
  );
}
