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
  Plus,
  Search,
  Settings,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { cn } from "@/lib/utils";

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

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  const isMenuRouteActive = menuLinks.some((item) => isActive(item.href));

  const activeTab =
    menuOpen || isMenuRouteActive
      ? "menu"
      : isActive("/photos")
        ? "photos"
        : isActive("/videos")
          ? "videos"
          : "home";

  const leftItems = [
    { key: "home", href: "/dashboard", label: "Home", icon: Home },
    { key: "photos", href: "/photos", label: "Photos", icon: ImageIcon },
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
              className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="pb-safe fixed inset-x-3 bottom-3 z-10 rounded-3xl border border-border-subtle bg-bg-surface p-5"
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
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
        <LayoutGroup id="mobile-nav">
          <nav
            aria-label="Mobile navigation"
            className="pointer-events-auto mx-auto grid max-w-[360px] grid-cols-5 items-center rounded-full border border-border-subtle/90 bg-white/92 p-1.5 backdrop-blur-xl"
            style={{
              boxShadow:
                "0 8px 28px rgba(23, 25, 30, 0.10), 0 1px 3px rgba(23, 25, 30, 0.05)",
            }}
          >
            {leftItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[11px] font-medium transition-colors",
                    active ? "text-accent-blue" : "text-text-secondary"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-nav-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                        mass: 0.8,
                      }}
                      className="absolute inset-0 rounded-full bg-[#3478F6]/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_3px_rgba(23,25,30,0.06)]"
                    />
                  )}
                  <Icon
                    className="relative z-10 h-4.5 w-4.5"
                    strokeWidth={active ? 2.2 : 1.8}
                  />
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}

            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={onOpenUpload}
                aria-label="Move to NOMORE"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-blue text-white shadow-sm transition-transform active:scale-95"
              >
                <Plus className="h-5 w-5" strokeWidth={2.4} />
              </button>
            </div>

            <Link
              href="/videos"
              className={cn(
                "relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[11px] font-medium transition-colors",
                activeTab === "videos" ? "text-accent-blue" : "text-text-secondary"
              )}
            >
              {activeTab === "videos" && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 32,
                    mass: 0.8,
                  }}
                  className="absolute inset-0 rounded-full bg-[#3478F6]/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_3px_rgba(23,25,30,0.06)]"
                />
              )}
              <Video
                className="relative z-10 h-4.5 w-4.5"
                strokeWidth={activeTab === "videos" ? 2.2 : 1.8}
              />
              <span className="relative z-10">Videos</span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className={cn(
                "relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[11px] font-medium transition-colors",
                activeTab === "menu" ? "text-accent-blue" : "text-text-secondary"
              )}
            >
              {activeTab === "menu" && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 32,
                    mass: 0.8,
                  }}
                  className="absolute inset-0 rounded-full bg-[#3478F6]/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_3px_rgba(23,25,30,0.06)]"
                />
              )}
              <Menu
                className="relative z-10 h-4.5 w-4.5"
                strokeWidth={activeTab === "menu" ? 2.2 : 1.8}
              />
              <span className="relative z-10">Menu</span>
            </button>
          </nav>
        </LayoutGroup>
      </div>
    </>
  );
}
