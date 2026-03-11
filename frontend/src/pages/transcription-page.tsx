import { useParams, Link } from 'react-router';
import { PageHeader } from '@/components/layout/page-header';
import { TranscriptReader } from '@/components/transcription/transcript-reader';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { ErrorDisplay } from '@/components/shared/error-display';
import { useMediaDetail } from '@/hooks/use-media-detail';
import { MediaStatus } from '@/types/media';
import { formatDuration } from '@/lib/format';

export default function TranscriptionPage() {
  const { id } = useParams<{ id: string }>();
  const { data: media, isLoading, error, refetch } = useMediaDetail(id);

  if (isLoading) return <LoadingSkeleton lines={8} />;

  if (error) {
    return (
      <ErrorDisplay
        message={error instanceof Error ? error.message : 'Failed to load media'}
        onRetry={() => refetch()}
      />
    );
  }

  if (!media) {
    return <ErrorDisplay message="Media not found" />;
  }

  if (media.status !== MediaStatus.COMPLETED || !media.transcription) {
    return (
      <div className="animate-fade-in">
        <PageHeader title={media.originalName} />
        <div className="flex flex-col items-center justify-center rounded-lg border border-surface-600 bg-surface-800 px-6 py-16 text-center">
          <StatusBadge status={media.status} />
          <p className="mt-3 text-sm text-surface-300">
            {media.status === MediaStatus.FAILED
              ? 'Processing failed'
              : 'Transcription is still processing...'}
          </p>
        </div>
      </div>
    );
  }

  const { transcription } = media;

  return (
    <div className="animate-fade-in">
      <PageHeader title={media.originalName} subtitle="Transcription">
        <a
          href={`/api/media/${media.id}/transcription/export?format=md`}
          download
          className="rounded-md bg-surface-700 px-3 py-1.5 text-xs font-medium text-surface-200 transition-colors hover:bg-surface-600"
        >
          Download .md
        </a>
        {media.summary && (
          <Link
            to={`/media/${media.id}/summary`}
            className="rounded-md bg-surface-700 px-3 py-1.5 text-xs font-medium text-surface-200 transition-colors hover:bg-surface-600"
          >
            View Summary
          </Link>
        )}
      </PageHeader>

      <div className="mb-6 flex flex-wrap gap-x-4 gap-y-1 text-xs text-surface-400">
        {transcription.language && <span>Language: {transcription.language}</span>}
        {transcription.duration != null && (
          <span>Duration: {formatDuration(transcription.duration)}</span>
        )}
        <span>Provider: {transcription.provider}</span>
        {transcription.model && <span>Model: {transcription.model}</span>}
        <span>
          Transcribed: {new Date(transcription.createdAt).toLocaleDateString()}
        </span>
      </div>

      <TranscriptReader
        text={transcription.text}
        segments={transcription.segments}
      />
    </div>
  );
}
