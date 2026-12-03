"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthTransitionOverlay } from "@/components/ui/auth-loader";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to send reset link");
      }

      setSubmitted(true);
      toast.success("Reset link sent", {
        description: "Check your inbox for password reset instructions.",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <AuthTransitionOverlay
        open={loading}
        title="Sending reset link"
        description="Dispatching your 15-minute secure recovery link..."
      />

      <AuthShell
        title={submitted ? "Check your email." : "Reset your password."}
        description={
          submitted
            ? `If an account exists for ${email}, we sent a reset link that expires in 15 minutes.`
            : "Enter your account email and we will send you a 15-minute reset link."
        }
        footer={
          <p className="text-center text-sm text-stone-600">
            Remember your password?{" "}
            <Link href="/login" className="font-semibold text-[#C94A1E] hover:underline">
              Sign in
            </Link>
          </p>
        }
      >
        {submitted ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <p>Reset instructions sent. Check your spam folder if it does not arrive shortly.</p>
            </div>
            <Button variant="outline" className="h-11 w-full rounded-xl font-semibold" asChild>
              <Link href="/login">
                <ArrowLeft className="h-4 w-4" />
                Back to Sign In
              </Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                placeholder="owner@restaurant.in"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-xl border-stone-300 bg-white"
              />
            </div>

            <Button
              type="submit"
              variant="brand"
              className="h-11 w-full rounded-xl font-bold"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending Reset Link...</span>
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  <span>Send Reset Link</span>
                </>
              )}
            </Button>
          </form>
        )}
      </AuthShell>
    </>
  );
}
