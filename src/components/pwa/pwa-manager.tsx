"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Smartphone } from "@/components/ui/icons";
import { toast } from "sonner";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = React.useState(false);
  const [isIosSafari, setIsIosSafari] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent || "";
    const ios = /iPad|iPhone|iPod/.test(ua);
    const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    setIsIosSafari(ios && safari && !standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      toast.success("Tablory installed on your device");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const promptInstall = React.useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return true;
    }
    if (isIosSafari) {
      toast.info("On iPhone/iPad: tap Share in Safari, then choose 'Add to Home Screen'.", {
        duration: 6000,
      });
      return true;
    }
    return false;
  }, [deferredPrompt, isIosSafari]);

  return {
    canInstall: !isStandalone && (Boolean(deferredPrompt) || isIosSafari),
    isStandalone,
    isIosSafari,
    promptInstall,
  };
}

/**
 * Registers the safe static-only service worker and displays a clear
 * offline / reconnected status banner without interrupting active work.
 */
export function PwaRuntimeBridge() {
  const [isOffline, setIsOffline] = React.useState(false);
  const [justReconnected, setJustReconnected] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    // Register safe static-only SW
    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Ignore SW registration failure on unsupported/restricted environments
      });
    }

    setIsOffline(!navigator.onLine);

    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    const onOffline = () => {
      setIsOffline(true);
      setJustReconnected(false);
    };
    const onOnline = () => {
      setIsOffline(false);
      setJustReconnected(true);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => setJustReconnected(false), 3500);
    };

    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, []);

  if (!isOffline && !justReconnected) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={
        isOffline
          ? "flex items-center justify-center gap-2 bg-amber-600 px-4 py-2 text-center text-xs font-semibold text-white"
          : "flex items-center justify-center gap-2 bg-[#059669] px-4 py-2 text-center text-xs font-semibold text-white"
      }
    >
      {isOffline ? (
        <>
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>You are offline. Live orders, payments, and saves require a connection.</span>
        </>
      ) : (
        <>
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>Connection restored — syncing latest restaurant data.</span>
        </>
      )}
    </div>
  );
}

export function PwaInstallMenuRow({ onDone }: { onDone?: () => void }) {
  const { canInstall, isIosSafari, promptInstall } = usePwaInstall();
  if (!canInstall) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        await promptInstall();
        onDone?.();
      }}
      className="flex min-h-[48px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm font-medium text-[#18181B] active:bg-[#FAF8F5] cursor-pointer"
    >
      <span className="flex items-center gap-3">
        <Smartphone className="h-5 w-5 shrink-0 text-[#E15A2B]" />
        <span>{isIosSafari ? "Add to Home Screen" : "Install Tablory App"}</span>
      </span>
      <span className="rounded-full bg-[#FDF0E9] px-2 py-0.5 text-[11px] font-semibold text-[#C94A1E]">
        PWA
      </span>
    </button>
  );
}
