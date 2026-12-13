import Link from "next/link";
import { Shield } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  className,
  showWordmark = true,
}: {
  href?: string;
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 font-semibold tracking-tight text-text-primary",
        className
      )}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-blue text-white shadow-xs">
        <Shield className="h-4 w-4" strokeWidth={2.2} />
      </span>
      {showWordmark && (
        <span className="text-[15px] font-semibold tracking-[0.06em]">
          NOMORE
        </span>
      )}
    </Link>
  );
}
