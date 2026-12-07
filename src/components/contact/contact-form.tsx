"use client";

import * as React from "react";
import { CheckCircle2, Loader2, ArrowRight } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const CATEGORIES = [
  "Onboarding & Setup",
  "Billing & Subscriptions",
  "Technical Support",
  "Sales & Demo",
  "Other",
] as const;

export function ContactForm() {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [businessName, setBusinessName] = React.useState("");
  const [category, setCategory] = React.useState<(typeof CATEGORIES)[number]>("Onboarding & Setup");
  const [phone, setPhone] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [website, setWebsite] = React.useState(""); // honeypot
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [referenceId, setReferenceId] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          businessName: businessName || undefined,
          category,
          phone: phone || undefined,
          message,
          website: website || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Could not submit your inquiry. Please try again.");
      }
      setReferenceId(json.referenceId);
      setName("");
      setEmail("");
      setBusinessName("");
      setPhone("");
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (referenceId) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-[var(--radius-card)] border border-emerald-200 bg-white p-6 text-center shadow-2xs sm:p-8"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--radius-control)] bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-[#18181B]">Inquiry received</h2>
        <p className="mt-2 text-sm leading-6 text-[#57534E]">
          Thank you for writing to Tablory. We sent an acknowledgement to your email and routed your
          request to our team.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] px-3.5 py-2 text-xs font-semibold text-[#18181B]">
          <span>Reference:</span>
          <span className="font-mono text-[#E15A2B]">{referenceId}</span>
        </div>
        <div className="mt-6">
          <Button type="button" variant="outline" size="sm" onClick={() => setReferenceId(null)}>
            Send another inquiry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[var(--radius-card)] border border-[var(--border)] bg-white p-5 shadow-2xs sm:p-7 space-y-4"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#E15A2B]">
          Send a message
        </p>
        <h2 className="mt-1 text-xl font-bold tracking-tight text-[#18181B]">
          Direct support form
        </h2>
      </div>

      {/* Hidden honeypot anti-spam trap */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-name">Your name *</Label>
          <Input
            id="contact-name"
            required
            placeholder="e.g. Rajesh Sharma"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contact-email">Email address *</Label>
          <Input
            id="contact-email"
            type="email"
            required
            placeholder="owner@restaurant.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-business">Restaurant or business name</Label>
          <Input
            id="contact-business"
            placeholder="e.g. Spice Garden Kitchen"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contact-phone">Phone (optional)</Label>
          <Input
            id="contact-phone"
            type="tel"
            placeholder="+91 98100 00000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-category">Topic *</Label>
        <select
          id="contact-category"
          value={category}
          onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
          className="flex min-h-[44px] sm:min-h-0 sm:h-10 w-full rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-3 text-sm text-[#18181B]"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-message">How can we help? *</Label>
        <Textarea
          id="contact-message"
          rows={4}
          required
          minLength={10}
          maxLength={3000}
          placeholder="Tell us about your restaurant, menu setup, billing question, or technical issue..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      {error && (
        <p role="alert" className="rounded-[var(--radius-control)] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      <Button type="submit" variant="brand" disabled={submitting} className="w-full">
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        <span>{submitting ? "Sending..." : "Send Inquiry"}</span>
        {!submitting && <ArrowRight className="h-4 w-4" />}
      </Button>
    </form>
  );
}
