"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MediaLibraryView } from "@/components/media/media-library-view";
import { MediaGridSkeleton } from "@/components/ui/skeleton";
import type { MediaItem } from "@/types/database";

export function SearchClient({
  initialQuery = "",
}: {
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState<string>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState("newest");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [items, setItems] = useState<MediaItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const buildUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (type !== "all") params.set("type", type);
    if (favoritesOnly) params.set("favorites", "true");
    if (sort) params.set("sort", sort);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    return `/api/media?${params.toString()}`;
  }, [query, type, favoritesOnly, sort, dateFrom, dateTo]);

  const runSearch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(buildUrl());
      const data = await res.json();
      if (res.ok) {
        setItems(data.items ?? []);
        setNextCursor(data.nextCursor ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, [buildUrl]);

  useEffect(() => {
    const timer = setTimeout(() => {
      runSearch();
    }, 220);
    return () => clearTimeout(timer);
  }, [runSearch]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
          Search
        </h1>
        <p className="mt-0.5 text-sm text-text-secondary">
          Search by filename, album name, file type, or upload date.
        </p>
      </div>

      {/* SearchBar & Filter toggle */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search filenames, albums, MIME types..."
            className="pl-10"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Sort media"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-10 rounded-xl border border-border-subtle bg-bg-surface px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-accent-blue"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="largest">Largest first</option>
            <option value="smallest">Smallest first</option>
            <option value="name_asc">Name A–Z</option>
            <option value="name_desc">Name Z–A</option>
          </select>

          <Button
            variant={showFilters ? "subtle" : "secondary"}
            onClick={() => setShowFilters((s) => !s)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>
        </div>
      </div>

      {/* Type pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { value: "all", label: "All" },
          { value: "photo", label: "Photos" },
          { value: "video", label: "Videos" },
          { value: "document", label: "Documents" },
        ].map((pill) => (
          <button
            key={pill.value}
            type="button"
            onClick={() => setType(pill.value)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              type === pill.value
                ? "bg-accent-blue text-white"
                : "border border-border-subtle bg-bg-surface text-text-secondary hover:text-text-primary"
            }`}
          >
            {pill.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setFavoritesOnly((f) => !f)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
            favoritesOnly
              ? "bg-accent-blue text-white"
              : "border border-border-subtle bg-bg-surface text-text-secondary hover:text-text-primary"
          }`}
        >
          Favorites only
        </button>
      </div>

      {/* Advanced FilterMenu */}
      {showFilters && (
        <div className="grid gap-3 rounded-2xl border border-border-subtle bg-bg-surface p-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="date-from"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              Uploaded from
            </label>
            <Input
              id="date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="date-to"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              Uploaded to
            </label>
            <Input
              id="date-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </div>
      )}

      {loading ? (
        <MediaGridSkeleton count={12} />
      ) : (
        <MediaLibraryView
          initialItems={items}
          initialNextCursor={nextCursor}
          fetchUrlBase={buildUrl()}
          groupByDate={false}
          emptyTitle="No matching media"
          emptyDescription="Try adjusting your search query or filters."
        />
      )}
    </div>
  );
}
