"use client";

import React from "react";
import { RotateCcw, WifiOff } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg-main px-4 text-center text-text-primary">
      <Logo href="/" />
      <div className="mt-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-bg-surface text-text-secondary border border-border-subtle">
        <WifiOff className="h-6 w-6" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        You&apos;re offline
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-text-secondary">
        NOMORE requires an internet connection to securely stream your private
        cloud media. Reconnect and try again.
      </p>
      <Button
        onClick={() => window.location.reload()}
        className="mt-6"
        size="lg"
      >
        <RotateCcw className="h-4 w-4" />
        Retry connection
      </Button>
    </div>
  );
}
