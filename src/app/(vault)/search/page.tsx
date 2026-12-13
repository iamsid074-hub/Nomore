import React from "react";
import { requireUser } from "@/lib/auth";
import { SearchClient } from "@/components/search/search-client";

export const metadata = {
  title: "Search",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireUser();
  const params = await searchParams;

  return <SearchClient initialQuery={params.q ?? ""} />;
}
