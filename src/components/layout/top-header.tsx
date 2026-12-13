"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, Settings, User } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";

export interface HeaderUser {
  id: string;
  email?: string;
  displayName?: string | null;
  avatarUrl?: string | null;
}

export function TopHeader({
  user,
  onOpenUpload,
}: {
  user?: HeaderUser | null;
  onOpenUpload: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/search");
    }
  };

  const initials = (user?.displayName || user?.email || "N")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="pt-safe sticky top-0 z-30 hidden border-b border-border-subtle bg-bg-surface/90 backdrop-blur-md lg:block">
      <div className="flex h-15 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3 lg:hidden">
          <Logo href="/dashboard" />
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="hidden max-w-md flex-1 sm:block"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search photos, videos, albums..."
              aria-label="Search media"
              className="h-9 w-full rounded-xl border border-border-subtle bg-bg-main pr-3 pl-9 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-2 focus-visible:outline-accent-blue"
            />
          </div>
        </form>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/search"
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-bg-main hover:text-text-primary sm:hidden"
          >
            <Search className="h-4.5 w-4.5" />
          </Link>

          <Button
            variant="subtle"
            size="sm"
            onClick={onOpenUpload}
            className="hidden sm:inline-flex lg:hidden"
          >
            <Plus className="h-4 w-4" />
            Upload
          </Button>

          <ThemeToggle />

          <Link
            href="/settings"
            aria-label="Settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-bg-main hover:text-text-primary lg:hidden"
          >
            <Settings className="h-4.5 w-4.5" />
          </Link>

          <Link
            href="/settings"
            aria-label="Account settings"
            title={user?.displayName || user?.email || "Account"}
            className="flex h-8.5 w-8.5 items-center justify-center overflow-hidden rounded-full border border-border-subtle bg-bg-main text-xs font-semibold text-text-primary transition-colors hover:border-accent-blue"
          >
            {user?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt={user.displayName || "Profile"}
                className="h-full w-full object-cover"
              />
            ) : user ? (
              <span>{initials}</span>
            ) : (
              <User className="h-4 w-4 text-text-secondary" />
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
