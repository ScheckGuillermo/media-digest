import { Link } from 'react-router';

interface EmptyStateProps {
  message: string;
  actionLabel?: string;
  actionTo?: string;
}

export function EmptyState({ message, actionLabel, actionTo }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-surface-600 px-6 py-16 text-center">
      <p className="mb-4 text-surface-300">{message}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="rounded-md bg-accent-500 px-4 py-2 text-sm font-medium text-surface-900 transition-colors hover:bg-accent-400"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
