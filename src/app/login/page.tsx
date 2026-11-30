"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2 } from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TabloryLogo } from "@/components/ui/tablory-logo";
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

  React.useEffect(() => {
    if (isVerified) {
      toast.success("Email verified successfully!", {
        description: "Please enter your password to start restaurant setup.",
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

    try {
      const result = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid email or password. Please verify your credentials.");
        toast.error("Sign in failed", {
          description: "The email or password you entered is incorrect.",
        });
        setLoading(false);
        return;
      }

      setAuthStage({
        title: "Welcome back!",
        description: "Opening your Tablory workspace...",
      });

      // Fetch session once to route super admins to /admin and owners to /dashboard
      const sessionRes = await fetch("/api/auth/session", { cache: "no-store" });
      const session = await sessionRes.json();

      if (session?.user?.role === "SUPER_ADMIN") {
        setAuthStage({
          title: "Welcome back!",
          description: "Launching Super Admin console...",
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
          <CardTitle className="text-xl">Sign in to your account</CardTitle>
          <CardDescription>
            Manage your restaurant&apos;s digital menu and table QR codes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {isVerified && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 flex items-center gap-2">
                <span className="font-semibold">✓ Email verified!</span> Sign in below to launch your restaurant onboarding.
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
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
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-[#E15A2B] hover:bg-[#d04f22] text-white font-semibold py-2.5 cursor-pointer"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-stone-500">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-brand hover:underline"
            >
              Start 14-day free trial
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

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#FAF8F5]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-[#E15A2B]" />
        </div>
      }
    >
      <LoginFormInner />
    </React.Suspense>
  );
}
