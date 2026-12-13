import React from "react";
import { requireUser } from "@/lib/auth";
import { AuthenticatedShell } from "@/components/layout/authenticated-shell";

export const dynamic = "force-dynamic";

export default async function VaultLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireUser();

  return <AuthenticatedShell user={profile}>{children}</AuthenticatedShell>;
}
