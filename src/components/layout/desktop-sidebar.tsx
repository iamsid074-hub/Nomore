"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FolderHeart,
  Heart,
  Home,
  Image as ImageIcon,
  Plus,
  Search,
  Settings,
  Trash2,
  Video,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";

const primaryNav = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/photos", label: "Photos", icon: ImageIcon },
  { href: "/videos", label: "Videos", icon: Video },
  { href: "/albums", label: "Albums", icon: FolderHeart },
  { href: "/favorites", label: "Favorites", icon: Heart },
  { href: "/search", label: "Search", icon: Search },
];

const secondaryNav = [
  { href: "/recently-deleted", label: "Recently Deleted", icon: Trash2 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function DesktopSidebar({ onOpenUpload }: { onOpenUpload: () => void }) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  return (
    <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-border-subtle lg:bg-bg-surface">
      <div className="flex h-16 items-center px-5">
        <Logo href="/dashboard" />
      </div>

      <div className="px-4 pb-3">
        <Button
          onClick={onOpenUpload}
          className="w-full justify-center gap-2 rounded-xl"
          size="md"
        >
          <Plus className="h-4 w-4" />
          Move to NOMORE
        </Button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 py-2">
        {primaryNav.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150",
                active
                  ? "bg-accent-blue/10 text-accent-blue"
                  : "text-text-secondary hover:bg-bg-main hover:text-text-primary"
              )}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" strokeWidth={active ? 2.2 : 1.8} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="my-4 border-t border-border-subtle" />

        {secondaryNav.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150",
                active
                  ? "bg-accent-blue/10 text-accent-blue"
                  : "text-text-secondary hover:bg-bg-main hover:text-text-primary"
              )}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" strokeWidth={active ? 2.2 : 1.8} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border-subtle p-4">
        <p className="text-[11px] leading-relaxed text-text-secondary">
          Everything personal. One private place.
        </p>
      </div>
    </aside>
  );
}
