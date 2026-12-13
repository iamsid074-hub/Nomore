import React from "react";
import { requireUser } from "@/lib/auth";
import { ShareTargetClient } from "@/components/upload/share-target-client";

export const metadata = {
  title: "Share to NOMORE",
};

export default async function ShareTargetPage() {
  await requireUser();
  return <ShareTargetClient />;
}
