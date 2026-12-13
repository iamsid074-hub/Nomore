"use client";

import React, { useEffect, useState } from "react";
import { Download, RefreshCw, Share, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "nomore-install-dismissed";

export function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [dismissed, setDismissed] = useState(true);
  const [updateWaiting, setUpdateWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);
    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);

    queueMicrotask(() => {
      setIsStandalone(standalone);
      setDismissed(localStorage.getItem(DISMISS_KEY) === "1");
      setIsIosSafari(isIos && isSafari);
    });

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    // Register Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          if (reg.waiting) {
            setUpdateWaiting(reg.waiting);
          }
          reg.addEventListener("updatefound", () => {
            const next = reg.installing;
            if (!next) return;
            next.addEventListener("statechange", () => {
              if (
                next.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                setUpdateWaiting(next);
              }
            });
          });
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const handleInstallAndroid = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  const handleApplyUpdate = () => {
    if (!updateWaiting) return;
    updateWaiting.postMessage({ type: "SKIP_WAITING" });
    window.location.reload();
  };

  return (
    <>
      {updateWaiting && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-accent-blue/30 bg-accent-blue/10 px-4 py-3 text-xs">
          <span className="font-medium text-text-primary">
            A new version of NOMORE is ready.
          </span>
          <Button size="sm" onClick={handleApplyUpdate}>
            <RefreshCw className="h-3.5 w-3.5" />
            Update
          </Button>
        </div>
      )}

      {!isStandalone && !dismissed && (deferredPrompt || isIosSafari) && (
        <div className="mb-4 flex items-start justify-between gap-3 rounded-2xl border border-border-subtle bg-bg-surface p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-blue/10 text-accent-blue">
              {isIosSafari ? (
                <Share className="h-4.5 w-4.5" />
              ) : (
                <Download className="h-4.5 w-4.5" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-text-primary">
                Install NOMORE
              </p>
              {deferredPrompt ? (
                <p className="mt-0.5 text-xs text-text-secondary">
                  Add NOMORE to your home screen for a fast, standalone app
                  experience.
                </p>
              ) : (
                <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
                  In Safari, tap the <strong>Share</strong> button, then choose{" "}
                  <strong>Add to Home Screen</strong>.
                </p>
              )}
              {deferredPrompt && (
                <Button
                  size="sm"
                  onClick={handleInstallAndroid}
                  className="mt-2.5"
                >
                  Install app
                </Button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install banner"
            className="rounded-lg p-1 text-text-secondary hover:bg-bg-main hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
}
