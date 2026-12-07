"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, RefreshCw } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { AuthShell } from "@/components/auth/auth-shell";
import { toast } from "sonner";

function VerifyEmailPromptInner() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  const [resending, setResending] = React.useState(false);
  const [resendCooldown, setResendCooldown] = React.useState(0);

  React.useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  async function handleResend() {
    if (!email || resendCooldown > 0) return;
    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        toast.success("Verification link sent!", {
          description: `We sent a new confirmation link to ${email}`,
        });
        setResendCooldown(60);
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to resend verification email.");
      }
    } catch {
      toast.error("Unable to resend verification email. Check your connection.");
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthShell
      title="Check your email."
      description={`We sent a verification link to ${email || "your registered email"}.`}
      footer={
        <p className="text-center text-sm text-stone-600">
          Already verified your inbox?{" "}
          <Link
            href={email ? `/login?email=${encodeURIComponent(email)}` : "/login"}
            className="font-semibold text-[#C94A1E] hover:underline"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <div className="space-y-5">
        <div className="space-y-2.5 border-y border-stone-200 py-4 text-sm text-stone-700">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Open your inbox and click &ldquo;Verify Email &amp; Start Onboarding&rdquo;.</span>
          </div>
          <p className="text-xs text-stone-500">
            Check your Spam or Promotions folder if it does not arrive within 1–2 minutes.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={resending || resendCooldown > 0}
            onClick={handleResend}
            className="h-11 w-full rounded-xl border-stone-300 bg-white font-semibold"
          >
            <RefreshCw className={`h-4 w-4 ${resending ? "animate-spin" : ""}`} />
            {resendCooldown > 0
              ? `Resend link in ${resendCooldown}s`
              : resending
                ? "Sending new link..."
                : "Resend verification email"}
          </Button>

          <Button variant="brand" className="h-11 w-full rounded-xl font-bold" asChild>
            <Link href={email ? `/login?email=${encodeURIComponent(email)}` : "/login"}>
              I&apos;ve Verified — Continue to Sign In
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPromptPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#FAF8F5]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-[#E15A2B]" />
        </div>
      }
    >
      <VerifyEmailPromptInner />
    </React.Suspense>
  );
}
