"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { CheckCircle2, Loader2 } from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthTransitionOverlay } from "@/components/ui/auth-loader";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = React.useState(() => searchParams.get("email") || "");
  const [password, setPassword] = React.useState("");
  const isVerified = searchParams.get("verified") === "true";
  const [loading, setLoading] = React.useState(false);
  const [authStage, setAuthStage] = React.useState({
    title: "Signing you in",
    description: "Verifying your credentials securely...",
  });
  const [error, setError] = React.useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = React.useState(false);
  const [resendingVerification, setResendingVerification] = React.useState(false);

  React.useEffect(() => {
    if (isVerified) {
      toast.success("Email verified successfully", {
        description: "Enter your password to open your restaurant workspace.",
      });
    }
  }, [isVerified]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setAuthStage({
      title: "Signing you in",
      description: "Verifying your credentials securely...",
    });
    setError(null);
    setNeedsVerification(false);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const result = await signIn("credentials", {
        email: normalizedEmail,
        password,
        redirect: false,
      });

      if (result?.code === "EMAIL_NOT_VERIFIED") {
        const msg =
          "Please verify your email address before signing in. Check your inbox (or Spam folder) for the verification link.";
        setNeedsVerification(true);
        setError(msg);
        toast.warning("Email verification required", {
          description: "Open the verification link sent to your email, or click Resend below.",
        });
        setLoading(false);
        return;
      }

      if (result?.error) {
        setError("Invalid email or password. Please verify your credentials.");
        toast.error("Sign in failed", {
          description: "The email or password you entered is incorrect.",
        });
        setLoading(false);
        return;
      }

      setAuthStage({
        title: "Welcome back",
        description: "Opening your Tablory workspace...",
      });

      const sessionRes = await fetch("/api/auth/session", { cache: "no-store" });
      const session = await sessionRes.json();

      if (session?.user?.role === "SUPER_ADMIN") {
        setAuthStage({
          title: "Welcome back",
          description: "Launching the Super Admin console...",
        });
        router.replace("/admin");
      } else {
        router.replace("/dashboard");
      }
    } catch {
      setError("Unable to sign in right now. Please try again.");
      toast.error("Connection error", {
        description: "Unable to reach the server. Please check your network.",
      });
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;
    setResendingVerification(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json.error || "Could not resend verification email.");
      } else {
        toast.success("Verification email resent!", {
          description: `Check ${normalizedEmail} (and your Spam folder) for the new link.`,
        });
      }
    } catch {
      toast.error("Unable to resend verification email. Check your connection.");
    } finally {
      setResendingVerification(false);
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
        title="Welcome back."
        description="Sign in to your restaurant workspace."
        footer={
          <div className="space-y-3 text-center">
            <p className="text-sm text-stone-600">
              New to Tablory?{" "}
              <Link href="/register" className="font-semibold text-[#C94A1E] hover:underline">
                Start your 14-day free trial
              </Link>
            </p>
            <p className="text-xs text-stone-500">
              Invited staff can sign in with the email added by their restaurant owner.
            </p>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {isVerified && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                <span className="font-semibold">Email verified.</span> Sign in below to continue
                restaurant setup.
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className={
                needsVerification
                  ? "space-y-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-sm text-amber-950"
                  : "rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
              }
            >
              <p>{error}</p>
              {needsVerification && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={resendingVerification}
                  onClick={() => void handleResendVerification()}
                  className="h-9 border-amber-300 bg-white text-xs font-semibold text-amber-950 hover:bg-amber-100"
                >
                  {resendingVerification && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                  Resend verification email
                </Button>
              )}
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
              className="h-11 bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-brand hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 bg-white"
            />
          </div>

          <Button
            type="submit"
            className="h-11 w-full bg-brand text-white hover:bg-brand-hover"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </form>
      </AuthShell>
    </>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#FAF8F5]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-brand" />
        </div>
      }
    >
      <LoginFormInner />
    </React.Suspense>
  );
}
