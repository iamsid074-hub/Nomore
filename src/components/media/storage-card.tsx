import React from "react";
import Link from "next/link";
import { HardDrive } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatBytes } from "@/lib/utils";

export function StorageCard({
  usedBytes,
  quotaBytes,
  showManageLink = true,
}: {
  usedBytes: number;
  quotaBytes: number;
  showManageLink?: boolean;
}) {
  const safeQuota = Math.max(1, quotaBytes);
  const availableBytes = Math.max(0, safeQuota - usedBytes);
  const percentage = Math.min(100, Math.round((usedBytes / safeQuota) * 100));

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-blue/10 text-accent-blue">
            <HardDrive className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-text-primary">
              Cloud Storage
            </h2>
            <p className="text-xs text-text-secondary">
              {percentage}% of {formatBytes(safeQuota)} used
            </p>
          </div>
        </div>
        {showManageLink && (
          <Link
            href="/settings/storage"
            className="text-xs font-medium text-accent-blue hover:underline"
          >
            Manage
          </Link>
        )}
      </div>

      <div
        className="mt-4 h-2 w-full overflow-hidden rounded-full bg-border-subtle"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            percentage >= 90 ? "bg-danger" : "bg-accent-blue"
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <div>
          <p className="text-text-secondary">Used</p>
          <p className="mt-0.5 font-semibold text-text-primary">
            {formatBytes(usedBytes)}
          </p>
        </div>
        <div>
          <p className="text-text-secondary">Available</p>
          <p className="mt-0.5 font-semibold text-text-primary">
            {formatBytes(availableBytes)}
          </p>
        </div>
        <div>
          <p className="text-text-secondary">Total Quota</p>
          <p className="mt-0.5 font-semibold text-text-primary">
            {formatBytes(safeQuota)}
          </p>
        </div>
      </div>
    </Card>
  );
}
