export default function VaultLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div
        aria-label="Loading"
        className="h-6 w-6 animate-spin rounded-full border-2 border-border-subtle border-t-accent-blue"
      />
    </div>
  );
}
