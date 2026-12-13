import React from "react";
import { requireUser } from "@/lib/auth";
import { SecurityClient } from "@/components/settings/security-client";

export const metadata = {
  title: "Security Settings",
};

export default async function SecuritySettingsPage() {
  const { user } = await requireUser();
  return <SecurityClient email={user.email ?? ""} />;
}
