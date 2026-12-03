"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MARKETING_EVENTS,
  trackMarketingEventAsync,
} from "@/lib/analytics/marketing-events";
import { Check, Loader2 } from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthTransitionOverlay } from "@/components/ui/auth-loader";

const TRIAL_POINTS = ["14 days free", "No card required", "Cancel anytime"] as const;

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [authStage, setAuthStage] = React.useState({
    title: "Creating your account",
    description: "Setting up your 14-day free trial...",
  });
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setAuthStage({
      title: "Creating your account",
      description: "Setting up your 14-day free trial...",
    });
    setError(null);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Registration failed.";
        setError(msg);
        toast.error("Registration failed", {
          description: msg,
        });
        setLoading(false);
        return;
      }

      const createdUserId = typeof data?.user?.id === "string" ? data.user.id : "";
      await trackMarketingEventAsync(
        MARKETING_EVENTS.SIGN_UP,
        { event_category: "conversion", status: "success", method: "email" },
        {
          dedupeKey: createdUserId ? `user:${createdUserId}` : "registration_confirmed",
          scope: "local",
          timeoutMs: 400,
        },
      );

      setAuthStage({
        title: "Account created",
        description: "Sending your verification email...",
      });

      toast.success("Account created successfully", {
        description: "Check your inbox to verify your email before continuing.",
      });

      router.replace(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
    } catch {
      setError("Something went wrong. Please try again.");
      toast.error("Registration error", {
        description: "Unable to complete signup. Please verify your connection.",
      });
      setLoading(false);
    }
  }

  return (
    <>
      <AuthTransitionOverlay
        open={loading}
        title={authStage.title}
        description={authStage.description}
      />

      <AuthShell
        eyebrow="Start your trial"
        title="Open your restaurant workspace"
        description="Build your menu, generate table QR codes, and take your first live order. No credit card required."
        footer={
          <p className="text-center text-sm text-stone-600">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-brand hover:underline">
              Sign in
            </Link>
          </p>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="name">Your full name</Label>
            <Input
              id="name"
              type="text"
              placeholder="e.g. Amit Verma"
              autoComplete="name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Work email</Label>
            <Input
              id="email"
              type="email"
              placeholder="owner@restaurant.in"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <PasswordInput
              id="password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 bg-white"
            />
            <p className="text-[11px] leading-5 text-stone-500">
              Use at least 8 characters. Avoid reusing a password from another service.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-2 rounded-xl border border-stone-200 bg-white px-3.5 py-3">
            {TRIAL_POINTS.map((point) => (
              <span
                key={point}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600"
              >
                <Check className="h-3.5 w-3.5 text-brand" />
                {point}
              </span>
            ))}
          </div>

          <Button
            type="submit"
            className="h-11 w-full bg-brand text-white hover:bg-brand-hover"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Setting up account...
              </>
            ) : (
              "Start 14-day free trial"
            )}
          </Button>

          <p className="text-center text-[11px] leading-5 text-stone-500">
            By creating an account you agree to the{" "}
            <Link href="/terms" className="font-semibold text-stone-700 underline underline-offset-2">
              Terms
            </Link>
            ,{" "}
            <Link href="/privacy" className="font-semibold text-stone-700 underline underline-offset-2">
              Privacy Policy
            </Link>
            , and{" "}
            <Link
              href="/refund-policy"
              className="font-semibold text-stone-700 underline underline-offset-2"
            >
              Refund Policy
            </Link>
            .
          </p>
        </form>
      </AuthShell>
    </>
  );
}
