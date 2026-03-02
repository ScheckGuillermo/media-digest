interface LoadingSkeletonProps {
  lines?: number;
  className?: string;
}

export function LoadingSkeleton({ lines = 3, className = '' }: LoadingSkeletonProps) {
  return (
    <div className={`space-y-4 ${className}`} role="status" aria-label="Loading">
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className="h-4 animate-pulse-slow rounded bg-surface-700"
          style={{ width: `${75 + Math.random() * 25}%` }}
        />
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="rounded-lg border border-surface-600 bg-surface-800 p-5">
      <div className="mb-3 h-5 w-3/4 animate-pulse-slow rounded bg-surface-700" />
      <div className="mb-2 h-3 w-1/2 animate-pulse-slow rounded bg-surface-700" />
      <div className="h-3 w-1/3 animate-pulse-slow rounded bg-surface-700" />
    </div>
  );
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}
