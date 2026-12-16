"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Mail, MessageSquareHeart, Phone, Send, Sparkles, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import type { HelpDeskSourceChip } from "@/lib/helpdesk/knowledge";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  sources?: HelpDeskSourceChip[];
  refusalOrFallback?: boolean;
}

const SUGGESTED_QUESTIONS = [
  "Registration fee for all events?",
  "How do event deadlines work?",
  "Registration ID format (TB/TG/TU)?",
  "Accommodation coordinator contact?",
  "How to download acknowledgements?",
  "My college isn't listed — what do I do?",
];

export function HelpDeskWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: `Vanakkam! Ask me anything about ${BRAND.name} events, rules, fees, deadlines, accommodation, approved colleges, or Registration IDs. I only reply from verified official data.`,
      sources: [{ label: "Browse Events", href: "/events" }],
    },
  ]);

  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const isAdminRoute = pathname?.startsWith("/admin");

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;

    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }

      if (e.key === "Tab" && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (isAdminRoute) return null;

  const sendQuestion = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/helpdesk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        answer?: string;
        sources?: HelpDeskSourceChip[];
        refusalOrFallback?: boolean;
        error?: string;
      };

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text:
              json.error ??
              "Help Desk is temporarily busy. Please contact the official organisers below:",
            refusalOrFallback: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text:
            json.answer ??
            "I can’t verify that from official TRACES’27 information. Please contact the official organisers directly:",
          sources: json.sources ?? [],
          refusalOrFallback: Boolean(json.refusalOrFallback),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: "Network error while contacting Help Desk. Please reach our organisers directly:",
          refusalOrFallback: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <>
      {!open ? (
        <div className="no-print fixed right-3 bottom-[68px] z-[var(--z-sticky)] sm:right-5 sm:bottom-[72px]">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`Open ${BRAND.name} Help Desk chat`}
            data-testid="helpdesk-trigger"
            className="dark-surface inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--gold)] bg-[var(--maroon)] px-3.5 py-2 text-xs font-extrabold text-[var(--ivory)] shadow-[var(--glow-gold)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[var(--maroon-bright)] sm:px-4"
          >
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--teal)] opacity-75 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--teal)]" />
            </span>
            <MessageSquareHeart className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
            <span className="sm:hidden">Help Desk</span>
            <span className="hidden sm:inline">{BRAND.name} Help Desk</span>
          </button>
        </div>
      ) : null}

      {open ? (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${BRAND.name} Help Desk`}
          data-testid="helpdesk-panel"
          className="dark-surface no-print fixed inset-0 z-[var(--z-drawer)] flex h-[100dvh] w-full flex-col overflow-hidden border border-[var(--gold)]/45 bg-[var(--surface)] text-[var(--ivory)] shadow-[var(--shadow-4)] sm:inset-auto sm:right-6 sm:bottom-20 sm:h-[580px] sm:max-h-[82vh] sm:w-[410px] sm:rounded-[var(--radius-xl)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border-soft)] bg-[var(--night-deep)] px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--gold)]/50 bg-[var(--maroon)] text-[var(--gold)]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-sm font-extrabold text-[var(--ivory)]">
                  {BRAND.name} Help Desk
                </h2>
                <p className="text-[11px] text-[var(--gold)]">
                  Official Verified Information Assistant
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close Help Desk"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface)] text-[var(--ivory)] hover:border-[var(--gold)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Suggested Chips */}
          <div className="border-b border-[var(--border-soft)] bg-[var(--night)]/70 px-3 py-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendQuestion(q)}
                  disabled={loading}
                  className="min-h-8 shrink-0 rounded-[var(--radius-pill)] border border-[var(--gold)]/35 bg-[var(--surface-card)] px-3 py-1 text-[11px] font-semibold text-[var(--ivory)] transition hover:border-[var(--gold)] hover:bg-[var(--maroon)] disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Message Feed */}
          <div
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-[var(--radius-lg)] px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line sm:text-[13px] ${
                    msg.role === "user"
                      ? "bg-[var(--maroon)] text-[var(--cream)]"
                      : "border border-[var(--border-soft)] bg-[var(--night-deep)] text-[var(--ivory)]"
                  }`}
                >
                  {msg.text}

                  {msg.refusalOrFallback ? (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--border-soft)] pt-2.5">
                      <a
                        href={siteConfig.contact.enquiryPhone.tel}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--gold)] px-3 py-1 text-[11px] font-extrabold text-[var(--night)]"
                      >
                        <Phone className="h-3 w-3" aria-hidden="true" />
                        <span>Call {siteConfig.contact.enquiryPhone.display}</span>
                      </a>
                      <a
                        href={`mailto:${siteConfig.contact.email}`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--gold)]/50 px-3 py-1 text-[11px] font-bold text-[var(--ivory)]"
                      >
                        <Mail className="h-3 w-3" aria-hidden="true" />
                        <span>Email Organisers</span>
                      </a>
                      <a
                        href={siteConfig.contact.instagram.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--border-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--gold)]"
                      >
                        <span>{siteConfig.contact.instagram.handle}</span>
                      </a>
                    </div>
                  ) : null}

                  {msg.sources && msg.sources.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {msg.sources.map((src) => (
                        <Link
                          key={`${msg.id}-${src.href}-${src.label}`}
                          href={src.href}
                          onClick={() => setOpen(false)}
                          className="inline-flex min-h-7 items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--gold)]/35 bg-[var(--surface-card)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--gold)] hover:bg-[var(--maroon)]"
                        >
                          <span>{src.label}</span>
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}

            {loading ? (
              <div className="flex items-start">
                <div className="rounded-[var(--radius-lg)] border border-[var(--border-soft)] bg-[var(--night-deep)] px-3.5 py-2.5 text-xs text-[var(--gold)]">
                  Checking official {BRAND.name} records...
                </div>
              </div>
            ) : null}
            <div ref={endRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[var(--border-soft)] bg-[var(--night-deep)] p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={400}
              placeholder="Ask about events, fees, deadlines..."
              aria-label="Ask a question to TRACES Help Desk"
              className="min-h-11 flex-1 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/30 bg-[var(--bg)] px-4 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ember text-[var(--night)] shadow-ember transition hover:brightness-110 disabled:opacity-45"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}
