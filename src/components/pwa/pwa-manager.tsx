"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Download, Smartphone, X } from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_STORAGE_KEY = "tablory_pwa_banner_dismissed_at";
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Module-level install prompt store so a beforeinstallprompt event fired on / or /login
// is preserved when the user navigates into /dashboard or /admin.
let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let sharedIsInstalled = false;
const promptListeners = new Set<() => void>();

function notifyPromptListeners() {
  promptListeners.forEach((cb) => cb());
}

function setSharedDeferredPrompt(ev: BeforeInstallPromptEvent | null) {
  sharedDeferredPrompt = ev;
  notifyPromptListeners();
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(sharedDeferredPrompt);
  const [isStandalone, setIsStandalone] = React.useState(sharedIsInstalled);
  const [isIosSafari, setIsIosSafari] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      sharedIsInstalled ||
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent || "";
    const ios = /iPad|iPhone|iPod/.test(ua);
    const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    setIsIosSafari(ios && safari && !standalone);

    const sync = () => {
      setDeferredPrompt(sharedDeferredPrompt);
      if (sharedIsInstalled) setIsStandalone(true);
    };
    sync();
    promptListeners.add(sync);
    return () => {
      promptListeners.delete(sync);
    };
  }, []);

  const promptInstall = React.useCallback(async () => {
    if (isStandalone) return false;
    const promptEvent = sharedDeferredPrompt || deferredPrompt;
    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") {
        setSharedDeferredPrompt(null);
      }
      return true;
    }
    if (isIosSafari) {
      toast.info(
        "Install on iPhone/iPad: tap the Share button in Safari, then choose 'Add to Home Screen'.",
        { id: "ios-pwa-guide", duration: 8000 }
      );
      return true;
    }
    return false;
  }, [deferredPrompt, isIosSafari, isStandalone]);

  return {
    canInstall: !isStandalone && (Boolean(deferredPrompt) || isIosSafari),
    isStandalone,
    isIosSafari,
    promptInstall,
  };
}

/**
 * Registers the production-safe static-only service worker globally, captures
 * beforeinstallprompt across route transitions, surfaces non-disruptive update
 * notifications, and shows clear offline/reconnected banners.
 */
export function PwaRuntimeBridge() {
  const [isOffline, setIsOffline] = React.useState(false);
  const [justReconnected, setJustReconnected] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setSharedDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      sharedIsInstalled = true;
      setSharedDeferredPrompt(null);
      toast.success("Tablory installed on your device");
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    let registrationRef: ServiceWorkerRegistration | null = null;

    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((registration) => {
          registrationRef = registration;

          const notifyUpdate = (worker: ServiceWorker) => {
            toast.info("A new version of Tablory is ready", {
              id: "pwa-update-available",
              description: "Refresh when convenient — active orders will not be interrupted.",
              duration: 12000,
              action: {
                label: "Update",
                onClick: () => {
                  navigator.serviceWorker.addEventListener(
                    "controllerchange",
                    () => window.location.reload(),
                    { once: true }
                  );
                  worker.postMessage({ type: "SKIP_WAITING" });
                },
              },
            });
          };

          if (registration.waiting && navigator.serviceWorker.controller) {
            notifyUpdate(registration.waiting);
          }

          registration.addEventListener("updatefound", () => {
            const installing = registration.installing;
            if (!installing) return;
            installing.addEventListener("statechange", () => {
              if (
                installing.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                notifyUpdate(installing);
              }
            });
          });
        })
        .catch(() => {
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
      registrationRef?.update().catch(() => {});
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => setJustReconnected(false), 3500);
    };

    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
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
          ? "sticky top-0 z-[var(--z-toast)] flex items-center justify-center gap-2 bg-amber-700 px-4 py-2 text-center text-xs font-semibold text-white"
          : "sticky top-0 z-[var(--z-toast)] flex items-center justify-center gap-2 bg-[#059669] px-4 py-2 text-center text-xs font-semibold text-white"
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
        App
      </span>
    </button>
  );
}

export function PwaInstallButton() {
  const { canInstall, isIosSafari, promptInstall } = usePwaInstall();
  if (!canInstall) return null;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => void promptInstall()}
      className="h-9 text-xs font-semibold"
    >
      <Download className="h-3.5 w-3.5 text-[#E15A2B]" />
      <span>{isIosSafari ? "Add App" : "Install App"}</span>
    </Button>
  );
}

export function PwaInstallBanner() {
  const { canInstall, isIosSafari, promptInstall } = usePwaInstall();
  const [dismissed, setDismissed] = React.useState(true);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
      if (!raw) {
        setDismissed(false);
        return;
      }
      const ts = Number(raw);
      setDismissed(Number.isFinite(ts) && Date.now() - ts < DISMISS_TTL_MS);
    } catch {
      setDismissed(false);
    }
  }, []);

  if (!canInstall || dismissed) return null;

  function handleDismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  }

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-white px-4 py-3 shadow-2xs">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[#FDF0E9] text-[#E15A2B]">
          <Smartphone className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#18181B]">
            Install Tablory for faster service
          </p>
          <p className="text-xs text-[#57534E]">
            {isIosSafari
              ? "Tap Share in Safari and choose Add to Home Screen for full-screen access."
              : "Launch directly from your home screen or desktop with instant access to Live Orders."}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="brand"
          onClick={() => void promptInstall()}
        >
          {isIosSafari ? "How to install" : "Install App"}
        </Button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:h-8 sm:w-8 items-center justify-center rounded-[var(--radius-control)] text-[#78716C] hover:bg-stone-100 hover:text-[#18181B] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
