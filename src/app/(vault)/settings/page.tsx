import React from "react";
import { requireUser } from "@/lib/auth";
import { SettingsClient } from "@/components/settings/settings-client";

export const metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const { user, profile } = await requireUser();

  return (
    <SettingsClient
      email={user.email ?? ""}
      initialDisplayName={profile.displayName ?? ""}
    />
  );
}
