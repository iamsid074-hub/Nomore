"use client";

import React from "react";
import { AppShell } from "@/components/layout/app-shell";
import type { HeaderUser } from "@/components/layout/top-header";
import { UploadProvider } from "@/components/upload/upload-provider";
import { UploadModal } from "@/components/upload/upload-modal";
import { InstallAppBanner } from "@/components/pwa/pwa-manager";
import { LaunchSplash } from "@/components/ui/launch-splash";

export function AuthenticatedShell({
  user,
  children,
}: {
  user: HeaderUser;
  children: React.ReactNode;
}) {
  return (
    <UploadProvider>
      <LaunchSplash />
      <AppShell user={user} uploadOverlay={<UploadModal />}>
        <InstallAppBanner />
        {children}
      </AppShell>
    </UploadProvider>
  );
}
