"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, LogOut, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SettingsSection } from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast-notifications";

export function SecurityClient({ email }: { email: string }) {
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [revoking, setRevoking] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast({
        title: "Password too short",
        description: "Must be at least 8 characters.",
        variant: "error",
      });
      return;
    }
    if (password !== confirm) {
      toast({ title: "Passwords do not match", variant: "error" });
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword("");
      setConfirm("");
      toast({ title: "Password updated", variant: "success" });
    } catch (err) {
      toast({
        title: "Could not update password",
        description: err instanceof Error ? err.message : "Try again",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOutOthers = async () => {
    setRevoking(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut({ scope: "others" });
      if (error) throw error;
      toast({
        title: "Other sessions signed out",
        description: "Only this device remains signed in.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Could not sign out other sessions",
        description: err instanceof Error ? err.message : "Try again",
        variant: "error",
      });
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Settings
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-text-primary">
          Security
        </h1>
      </div>

      <SettingsSection
        title="Change Password"
        description={`Update the password for ${email}.`}
      >
        <form onSubmit={handlePasswordChange} className="max-w-sm space-y-3">
          <div>
            <label
              htmlFor="new-pw"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              New password
            </label>
            <Input
              id="new-pw"
              type="password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </div>
          <div>
            <label
              htmlFor="confirm-pw"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              Confirm new password
            </label>
            <Input
              id="confirm-pw"
              type="password"
              minLength={8}
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          <Button type="submit" isLoading={saving}>
            <Lock className="h-4 w-4" />
            Update password
          </Button>
        </form>
      </SettingsSection>

      <SettingsSection
        title="Sessions"
        description="Revoke access on any other phones, tablets, or browsers."
      >
        <Button
          variant="secondary"
          onClick={handleSignOutOthers}
          isLoading={revoking}
        >
          <LogOut className="h-4 w-4" />
          Sign out other sessions
        </Button>
      </SettingsSection>

      <SettingsSection title="Vault Protection">
        <div className="flex items-start gap-3 text-sm text-text-secondary">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent-blue" />
          <div className="space-y-1.5 leading-relaxed">
            <p>
              All media is stored in a private Cloudflare R2 bucket and accessed
              exclusively through short-lived signed URLs issued after
              server-side session verification.
            </p>
            <p>
              Database records are isolated per account using PostgreSQL Row
              Level Security (RLS). Transfers use TLS in transit and
              provider-side encryption at rest.
            </p>
          </div>
        </div>
      </SettingsSection>
    </div>
  );
}
