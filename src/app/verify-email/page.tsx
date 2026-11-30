"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Mail, CheckCircle2, RefreshCw, ArrowRight } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TabloryLogo } from "@/components/ui/tablory-logo";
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
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF8F5] px-4 py-8 sm:py-12">
      <Link href="/" className="mb-6 flex items-center">
        <TabloryLogo size="md" />
      </Link>

      <Card className="w-full max-w-[480px] border-stone-200/80 bg-white/95 shadow-xl sm:rounded-2xl">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 border border-orange-100 text-brand">
            <Mail className="h-7 w-7 text-brand" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-stone-900">
            Check your email inbox
          </CardTitle>
          <CardDescription className="text-sm text-stone-600 mt-2">
            We sent a verification link to:
            <span className="block mt-1 font-semibold text-stone-900 break-all text-base">
              {email || "your registered email"}
            </span>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 pt-4 text-center">
          <div className="rounded-xl border border-stone-100 bg-stone-50/80 p-4 text-left text-xs leading-relaxed text-stone-600 space-y-2">
            <div className="flex items-center gap-2 font-medium text-stone-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Step 1: Open your email inbox</span>
            </div>
            <div className="flex items-center gap-2 font-medium text-stone-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Step 2: Click &ldquo;Verify Email &amp; Start Onboarding&rdquo;</span>
            </div>
            <p className="pt-1 text-[11px] text-stone-400">
              Tip: If you don&apos;t see the email within 1-2 minutes, check your Spam or Promotions folder.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={resending || resendCooldown > 0}
              onClick={handleResend}
              className="w-full h-11 border-stone-200 text-stone-700 hover:bg-stone-50 cursor-pointer font-medium"
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${resending ? "animate-spin" : ""}`} />
              {resendCooldown > 0
                ? `Resend link in ${resendCooldown}s`
                : resending
                ? "Sending new link..."
                : "Resend verification email"}
            </Button>

            <Link href="/login" className="w-full">
              <Button
                variant="ghost"
                className="w-full text-stone-500 hover:text-stone-800 text-xs cursor-pointer"
              >
                Already verified? Sign in to your account <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      <p className="mt-8 text-center text-xs text-stone-400">
        &copy; {new Date().getFullYear()} Tablory &middot; Restaurant Management Platform
      </p>
    </div>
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
