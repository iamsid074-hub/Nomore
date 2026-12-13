import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FolderHeart,
  Lock,
  Shield,
  Smartphone,
  UploadCloud,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const features = [
  {
    icon: UploadCloud,
    title: "Direct, verified transfers",
    description:
      "Photos, videos, and personal files upload directly to private cloud storage with SHA-256 integrity checks.",
  },
  {
    icon: Lock,
    title: "Private by architecture",
    description:
      "Your vault is isolated by row-level security and short-lived signed URLs. Nothing is ever made public.",
  },
  {
    icon: FolderHeart,
    title: "Organized without duplicates",
    description:
      "Group memories into albums, mark favorites, search by filename or date, and recover deleted items for 30 days.",
  },
  {
    icon: Smartphone,
    title: "Made for phone and desktop",
    description:
      "Install NOMORE as a standalone app on iOS, Android, or desktop and access your library anywhere you sign in.",
  },
];

const transferSteps = [
  "Select photos, videos, or documents from your device",
  "NOMORE uploads directly to private cloud storage and verifies the checksum",
  "Access your library from any device — then manually free space on your phone",
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg-main text-text-primary">
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo href="/" />
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link
              href="/login"
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-text-secondary transition-colors hover:bg-bg-main hover:text-text-primary"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-9 items-center justify-center rounded-xl bg-accent-blue px-4 text-sm font-medium text-white transition-colors hover:bg-accent-blue-hover"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-4xl px-4 pt-16 pb-14 text-center sm:px-6 sm:pt-24 sm:pb-20">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-surface px-3.5 py-1.5 text-xs font-medium text-text-secondary">
            <Shield className="h-3.5 w-3.5 text-accent-blue" />
            Private Cloud Media Vault
          </div>

          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-text-primary sm:text-5xl md:text-6xl">
            Your gallery deserves a break.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-text-secondary sm:text-lg">
            Everything personal. One private place. Move photos, videos, and
            personal documents off your phone into your own secure cloud vault.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent-blue px-6 text-sm font-medium text-white transition-colors hover:bg-accent-blue-hover sm:w-auto"
            >
              Create your vault
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-border-subtle bg-bg-surface px-6 text-sm font-medium text-text-primary transition-colors hover:bg-bg-main sm:w-auto"
            >
              Sign in to NOMORE
            </Link>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-border-subtle bg-bg-surface p-6"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-blue/10 text-accent-blue">
                    <Icon className="h-5 w-5" strokeWidth={1.9} />
                  </div>
                  <h2 className="mt-4 text-base font-semibold tracking-tight text-text-primary">
                    {feature.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
          <div
            className="rounded-3xl border border-border-subtle bg-bg-surface p-6 sm:p-10"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <h2 className="text-xl font-semibold tracking-tight text-text-primary sm:text-2xl">
              Move to NOMORE in three calm steps
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              NOMORE never deletes originals from your device automatically.
              Every upload is verified before we suggest freeing space on your
              phone.
            </p>
            <ul className="mt-6 space-y-4">
              {transferSteps.map((step, index) => (
                <li key={step} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-blue" />
                  <span className="text-sm leading-relaxed text-text-primary">
                    <span className="font-medium">Step {index + 1}:</span>{" "}
                    {step}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-border-subtle bg-bg-surface py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-text-secondary sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} NOMORE. Private Cloud Media Vault.</p>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="hover:text-text-primary">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-text-primary">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
