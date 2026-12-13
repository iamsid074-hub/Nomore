"use client";

import React from "react";
import { cn } from "@/lib/utils";

export function UploadProgress({
  percentage,
  status,
  className,
}: {
  percentage: number;
  status?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  return (
    <div
      className={cn(
        "h-1.5 w-full overflow-hidden rounded-full bg-border-subtle",
        className
      )}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-200",
          status === "failed"
            ? "bg-danger"
            : status === "completed"
              ? "bg-success"
              : "bg-accent-blue"
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
