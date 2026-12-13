"use client";

import React, { createContext, useContext, useState } from "react";
import { DesktopSidebar } from "@/components/layout/desktop-sidebar";
import { MobileBottomNavigation } from "@/components/layout/mobile-bottom-nav";
import { TopHeader, type HeaderUser } from "@/components/layout/top-header";

interface AppShellContextValue {
  openUploadModal: () => void;
  closeUploadModal: () => void;
  isUploadModalOpen: boolean;
}

const AppShellContext = createContext<AppShellContextValue>({
  openUploadModal: () => {},
  closeUploadModal: () => {},
  isUploadModalOpen: false,
});

export function useAppShell() {
  return useContext(AppShellContext);
}

export function AppShell({
  user,
  children,
  uploadOverlay,
}: {
  user?: HeaderUser | null;
  children: React.ReactNode;
  uploadOverlay?: React.ReactNode;
}) {
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  return (
    <AppShellContext.Provider
      value={{
        openUploadModal: () => setIsUploadModalOpen(true),
        closeUploadModal: () => setIsUploadModalOpen(false),
        isUploadModalOpen,
      }}
    >
      <div className="flex min-h-screen w-full bg-bg-main text-text-primary">
        <DesktopSidebar onOpenUpload={() => setIsUploadModalOpen(true)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopHeader
            user={user}
            onOpenUpload={() => setIsUploadModalOpen(true)}
          />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-24 sm:px-6 lg:pb-10">
            {children}
          </main>
        </div>
        <MobileBottomNavigation
          onOpenUpload={() => setIsUploadModalOpen(true)}
        />
        {uploadOverlay}
      </div>
    </AppShellContext.Provider>
  );
}
