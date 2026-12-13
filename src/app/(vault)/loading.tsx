import { MediaGridSkeleton, SkeletonLoader } from "@/components/ui/skeleton";

export default function VaultLoading() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <SkeletonLoader className="h-8 w-40" />
        <SkeletonLoader className="h-10 w-36" />
      </div>
      <MediaGridSkeleton count={12} />
    </div>
  );
}
