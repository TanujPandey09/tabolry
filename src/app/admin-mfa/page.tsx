"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, ShieldCheck } from "@/components/ui/icons";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AdminMfaVerifyPage() {
  const router = useRouter();
  const [code, setCode] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/admin-mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Invalid verification code");
      toast.success("Verification successful");
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#FDF0E9] text-[#E15A2B]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">Super Admin Verification</CardTitle>
          <CardDescription>
            Enter the 6-digit code from your Authenticator app (or a backup recovery code) to continue to Tablory Admin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-mfa-code">Verification Code</Label>
              <Input
                id="admin-mfa-code"
                autoFocus
                autoComplete="one-time-code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456 or XXXX-XXXX"
                className="font-mono text-center text-lg tracking-widest"
              />
            </div>
            <Button
              type="submit"
              variant="brand"
              className="w-full"
              disabled={submitting || code.trim().length < 6}
            >
              {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Verify &amp; Continue
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
