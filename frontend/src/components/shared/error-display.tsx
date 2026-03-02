interface ErrorDisplayProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorDisplay({
  message = 'Something went wrong',
  onRetry,
}: ErrorDisplayProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-status-failed/20 bg-status-failed/5 px-6 py-12 text-center">
      <div className="mb-3 text-3xl">!</div>
      <p className="mb-4 text-surface-200">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="rounded-md bg-surface-700 px-4 py-2 text-sm font-medium text-surface-100 transition-colors hover:bg-surface-600"
        >
          Try again
        </button>
      )}
    </div>
  );
}
