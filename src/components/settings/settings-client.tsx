"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Download,
  HardDrive,
  Lock,
  LogOut,
  Monitor,
  Moon,
  Sun,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useTheme, type ThemeMode } from "@/components/providers/theme-provider";
import { SettingsSection } from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast-notifications";

export function SettingsClient({
  email,
  initialDisplayName,
}: {
  email: string;
  initialDisplayName: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [savingName, setSavingName] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingName(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: displayName.trim() }),
      });
      if (!res.ok) throw new Error();
      toast({ title: "Profile updated", variant: "success" });
      router.refresh();
    } catch {
      toast({ title: "Could not update profile", variant: "error" });
    } finally {
      setSavingName(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeletingAccount(true);
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: deleteConfirm }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Account deletion failed");
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/");
      router.refresh();
    } catch (err) {
      toast({
        title: "Account deletion failed",
        description: err instanceof Error ? err.message : "Try again",
        variant: "error",
      });
      setDeletingAccount(false);
    }
  };

  const themeOptions: Array<{
    value: ThemeMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
          Settings
        </h1>
        <p className="mt-0.5 text-sm text-text-secondary">
          Manage your NOMORE account, appearance, storage, and security.
        </p>
      </div>

      {/* Quick navigation cards */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/settings/storage"
          className="flex items-center justify-between rounded-2xl border border-border-subtle bg-bg-surface p-4 transition-colors hover:border-accent-blue/60"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-blue/10 text-accent-blue">
              <HardDrive className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-text-primary">Storage</p>
              <p className="text-xs text-text-secondary">
                Quota, breakdown & largest files
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-text-secondary" />
        </Link>

        <Link
          href="/settings/security"
          className="flex items-center justify-between rounded-2xl border border-border-subtle bg-bg-surface p-4 transition-colors hover:border-accent-blue/60"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-blue/10 text-accent-blue">
              <Lock className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-text-primary">Security</p>
              <p className="text-xs text-text-secondary">
                Password & active sessions
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-text-secondary" />
        </Link>
      </div>

      {/* Account */}
      <SettingsSection title="Account" description="Your personal vault identity.">
        <form onSubmit={handleSaveName} className="space-y-4">
          <div>
            <label
              htmlFor="account-email"
              className="mb-1.5 block text-xs font-medium text-text-secondary"
            >
              Email
            </label>
            <Input id="account-email" value={email} disabled />
          </div>

          <div>
            <label
              htmlFor="display-name"
              className="mb-1.5 block text-xs font-medium text-text-secondary"
            >
              Display name
            </label>
            <div className="flex gap-2">
              <Input
                id="display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={80}
              />
              <Button type="submit" isLoading={savingName}>
                Save
              </Button>
            </div>
          </div>
        </form>

        <div className="mt-5 border-t border-border-subtle pt-4">
          <Button
            variant="secondary"
            onClick={handleSignOut}
            isLoading={signingOut}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </SettingsSection>

      {/* Appearance */}
      <SettingsSection
        title="Appearance"
        description="Choose how NOMORE looks on this device."
      >
        <div className="grid grid-cols-3 gap-2.5">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTheme(opt.value)}
                className={`flex flex-col items-center gap-2 rounded-xl border p-3.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-accent-blue bg-accent-blue/10 text-accent-blue"
                    : "border-border-subtle bg-bg-main text-text-secondary hover:text-text-primary"
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </SettingsSection>

      {/* Privacy & Data */}
      <SettingsSection
        title="Privacy & Data"
        description="Export your metadata or permanently delete your vault."
      >
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/api/account/export"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border-subtle bg-bg-main px-4 text-sm font-medium text-text-primary hover:bg-bg-surface"
          >
            <Download className="h-4 w-4" />
            Export vault metadata
          </a>

          <Link
            href="/privacy"
            className="text-sm font-medium text-accent-blue hover:underline"
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            className="text-sm font-medium text-accent-blue hover:underline"
          >
            Terms of Service
          </Link>
        </div>

        <div className="mt-6 border-t border-border-subtle pt-4">
          <Button variant="danger" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Delete account
          </Button>
        </div>
      </SettingsSection>

      <Dialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete your NOMORE account?"
        description='This permanently deletes your account, all uploaded photos, videos, albums, and cloud objects. Type "DELETE MY ACCOUNT" to confirm.'
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <Input
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            placeholder="DELETE MY ACCOUNT"
            required
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeleteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              isLoading={deletingAccount}
              disabled={deleteConfirm !== "DELETE MY ACCOUNT"}
            >
              Permanently delete
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
