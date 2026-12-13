import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/ui/logo";

export const metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-bg-main text-text-primary">
      <header className="border-b border-border-subtle bg-bg-surface">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Logo href="/" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
        <p className="mt-2 text-sm text-text-secondary">
          Last updated: December 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-text-secondary">
          <section>
            <h2 className="text-base font-semibold text-text-primary">
              1. Private Storage Architecture
            </h2>
            <p className="mt-2">
              NOMORE stores your uploaded photos, videos, and documents in a
              private Cloudflare R2 object bucket, with metadata managed in
              PostgreSQL protected by Row Level Security (RLS). Media objects are
              never exposed via permanent public URLs; access is granted only to
              your authenticated session via short-lived signed URLs.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-text-primary">
              2. Encryption & Security
            </h2>
            <p className="mt-2">
              All transfers occur over TLS in transit, and objects are encrypted
              at rest by our storage and database providers. NOMORE verifies file
              integrity using SHA-256 checksums and file signature validation.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-text-primary">
              3. Device Originals
            </h2>
            <p className="mt-2">
              NOMORE never automatically deletes files from your phone or
              computer. You remain in full control of removing local copies after
              confirming your cloud upload has succeeded.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-text-primary">
              4. Data Export & Account Deletion
            </h2>
            <p className="mt-2">
              You may download your original files, export your account metadata,
              or permanently delete your account and all associated cloud objects
              at any time from Settings.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
