"use client";

import React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppShell } from "@/components/layout/app-shell";

export function DashboardUploadButton() {
  const { openUploadModal } = useAppShell();
  return (
    <Button onClick={openUploadModal} size="md">
      <Plus className="h-4 w-4" />
      Move to NOMORE
    </Button>
  );
}
