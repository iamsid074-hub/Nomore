"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FolderHeart,
  Heart,
  Home,
  Image as ImageIcon,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/providers/theme-provider";

const menuLinks = [
  { href: "/albums", label: "Albums", icon: FolderHeart },
  { href: "/favorites", label: "Favorites", icon: Heart },
  { href: "/search", label: "Search", icon: Search },
  { href: "/recently-deleted", label: "Recently Deleted", icon: Trash2 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function MobileBottomNavigation({
  onOpenUpload,
}: {
  onOpenUpload: () => void;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  const isMenuRouteActive = menuLinks.some((item) => isActive(item.href));

  const leftItems = [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/photos", label: "Photos", icon: ImageIcon },
  ];

  return (
    <>
      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="pb-safe fixed inset-x-0 bottom-0 z-10 rounded-t-3xl border-t border-border-subtle bg-bg-surface p-5"
              style={{ boxShadow: "var(--shadow-elevated)" }}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-text-primary">
                  More
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="rounded-xl p-1.5 text-text-secondary hover:bg-bg-main hover:text-text-primary"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              <div className="space-y-1">
                {menuLinks.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors",
                        active
                          ? "bg-accent-blue/10 text-accent-blue"
                          : "text-text-primary hover:bg-bg-main"
                      )}
                    >
                      <Icon className="h-4.5 w-4.5 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                <button
                  type="button"
                  onClick={() =>
                    setTheme(resolvedTheme === "dark" ? "light" : "dark")
                  }
                  className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-text-primary transition-colors hover:bg-bg-main"
                >
                  {resolvedTheme === "dark" ? (
                    <Sun className="h-4.5 w-4.5 shrink-0" />
                  ) : (
                    <Moon className="h-4.5 w-4.5 shrink-0" />
                  )}
                  <span>
                    {resolvedTheme === "dark" ? "Light mode" : "Dark mode"}
                  </span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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

          <Link
            href="/videos"
            className={cn(
              "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-medium transition-colors",
              isActive("/videos") ? "text-accent-blue" : "text-text-secondary"
            )}
          >
            <Video
              className="h-5 w-5"
              strokeWidth={isActive("/videos") ? 2.2 : 1.8}
            />
            <span>Videos</span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className={cn(
              "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-medium transition-colors",
              isMenuRouteActive || menuOpen
                ? "text-accent-blue"
                : "text-text-secondary"
            )}
          >
            <Menu
              className="h-5 w-5"
              strokeWidth={isMenuRouteActive || menuOpen ? 2.2 : 1.8}
            />
            <span>Menu</span>
          </button>
        </div>
      </nav>
    </>
  );
}
