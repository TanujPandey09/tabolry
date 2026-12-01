"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MARKETING_EVENTS,
  trackMarketingEventAsync,
} from "@/lib/analytics/marketing-events";
import { Loader2 } from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TabloryLogo } from "@/components/ui/tablory-logo";
import { AuthTransitionOverlay } from "@/components/ui/auth-loader";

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
        title: "Account Created!",
        description: "Sending your verification email...",
      });

      toast.success("Account created successfully!", {
        description: "Please check your inbox to verify your email before continuing.",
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
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF8F5] px-4 py-8 sm:py-12">
      <AuthTransitionOverlay
        open={loading}
        title={authStage.title}
        description={authStage.description}
      />
      <Link href="/" className="mb-6 flex items-center">
        <TabloryLogo size="lg" />
      </Link>

      <Card className="w-full max-w-md rounded-2xl border border-stone-200/90 bg-white shadow-sm p-1 sm:p-2">
        <CardHeader className="space-y-1">
          <CardTitle className="text-xl">Start your 14-day free trial</CardTitle>
          <CardDescription>
            Create your restaurant owner account — no credit card required
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="name">Your full name</Label>
              <Input
                id="name"
                type="text"
                placeholder="e.g. Amit Verma"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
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
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-[#18181B] hover:bg-stone-800 text-white font-bold h-11 rounded-xl shadow-sm transition-all"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2 text-[#E15A2B]" />
                  <span>Setting up account...</span>
                </>
              ) : (
                "Start 14-Day Free Trial"
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-[#E15A2B] hover:text-[#C2410C]">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
