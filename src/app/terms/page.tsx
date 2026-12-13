import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/ui/logo";

export const metadata = {
  title: "Terms of Service",
};

export default function TermsPage() {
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
        <h1 className="text-3xl font-semibold tracking-tight">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          Last updated: December 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-text-secondary">
          <section>
            <h2 className="text-base font-semibold text-text-primary">
              1. Your Content
            </h2>
            <p className="mt-2">
              You retain 100% ownership of all photos, videos, and files you
              upload to NOMORE. You are responsible for ensuring you have the
              rights to store the content you upload and that it complies with
              applicable laws.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-text-primary">
              2. Storage Quotas & Retention
            </h2>
            <p className="mt-2">
              Each account is subject to its configured storage quota. Items
              moved to Recently Deleted remain recoverable for the configured
              retention period (30 days by default) before permanent removal.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-text-primary">
              3. Service Availability
            </h2>
            <p className="mt-2">
              While NOMORE verifies every completed upload against cloud storage,
              you should only remove original files from your device after
              confirming the upload shows as Verified in your library.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
