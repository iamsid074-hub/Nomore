"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderHeart, Home, Image as ImageIcon, Plus, Video } from "lucide-react";
import { cn } from "@/lib/utils";

export function MobileBottomNavigation({
  onOpenUpload,
}: {
  onOpenUpload: () => void;
}) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  const leftItems = [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/photos", label: "Photos", icon: ImageIcon },
  ];

  const rightItems = [
    { href: "/videos", label: "Videos", icon: Video },
    { href: "/albums", label: "Albums", icon: FolderHeart },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-bg-surface/95 backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-2 pt-1.5">
        {leftItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-medium transition-colors",
                active ? "text-accent-blue" : "text-text-secondary"
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onOpenUpload}
            aria-label="Move to NOMORE"
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-blue text-white shadow-sm transition-transform active:scale-95"
          >
            <Plus className="h-5 w-5" strokeWidth={2.4} />
          </button>
        </div>

        {rightItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-medium transition-colors",
                active ? "text-accent-blue" : "text-text-secondary"
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
