import { memo, useState } from 'react';
import { Link } from 'react-router';
import type { Media } from '@/types/media';
import { MediaStatus } from '@/types/media';
import { StatusBadge } from '@/components/shared/status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { formatFileSize, formatRelativeTime } from '@/lib/format';

interface MediaCardProps {
  media: Media;
  onDelete: (id: string) => void;
  style?: React.CSSProperties;
}

function getMimeIcon(mimeType: string): string {
  if (mimeType.startsWith('video/')) return '\u{1F3AC}';
  return '\u{1F3B5}';
}

export const MediaCard = memo(function MediaCard({
  media,
  onDelete,
  style,
}: MediaCardProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isComplete = media.status === MediaStatus.COMPLETED;

  return (
    <>
      <div
        className="group rounded-lg border border-surface-600 bg-surface-800 p-5 transition-colors hover:border-surface-500"
        style={style}
      >
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-lg">{getMimeIcon(media.mimeType)}</span>
              <h3 className="truncate text-sm font-medium text-surface-50">
                {media.originalName}
              </h3>
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-surface-400">
              <span>{formatFileSize(media.size)}</span>
              <span>&middot;</span>
              <span>{formatRelativeTime(media.createdAt)}</span>
            </div>
          </div>
          <StatusBadge status={media.status} />
        </div>

        {media.status === MediaStatus.FAILED && media.errorMessage && (
          <p className="mb-3 text-xs text-status-failed">{media.errorMessage}</p>
        )}

        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {isComplete && (
              <>
                <Link
                  to={`/media/${media.id}/transcription`}
                  className="rounded-md bg-surface-700 px-3 py-1.5 text-xs font-medium text-surface-200 transition-colors hover:bg-surface-600 hover:text-surface-100"
                >
                  Transcription
                </Link>
                <Link
                  to={`/media/${media.id}/summary`}
                  className="rounded-md bg-surface-700 px-3 py-1.5 text-xs font-medium text-surface-200 transition-colors hover:bg-surface-600 hover:text-surface-100"
                >
                  Summary
                </Link>
              </>
            )}
          </div>
          <button
            onClick={() => setConfirmOpen(true)}
            className="rounded-md px-2 py-1 text-xs text-surface-400 opacity-0 transition-all hover:bg-status-failed/10 hover:text-status-failed group-hover:opacity-100"
          >
            Delete
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete media"
        message={`Are you sure you want to delete "${media.originalName}"? This action cannot be undone.`}
        onConfirm={() => {
          setConfirmOpen(false);
          onDelete(media.id);
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
});
