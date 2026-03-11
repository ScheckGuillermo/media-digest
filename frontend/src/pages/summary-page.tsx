import { useParams, Link } from 'react-router';
import { PageHeader } from '@/components/layout/page-header';
import { SummaryArticle } from '@/components/summary/summary-article';
import { KeyPointsPanel } from '@/components/summary/key-points-panel';
import { ActionItemsList } from '@/components/summary/action-items-list';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { ErrorDisplay } from '@/components/shared/error-display';
import { useMediaDetail } from '@/hooks/use-media-detail';
import { MediaStatus } from '@/types/media';

export default function SummaryPage() {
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

  if (media.status !== MediaStatus.COMPLETED || !media.summary) {
    return (
      <div className="animate-fade-in">
        <PageHeader title={media.originalName} />
        <div className="flex flex-col items-center justify-center rounded-lg border border-surface-600 bg-surface-800 px-6 py-16 text-center">
          <StatusBadge status={media.status} />
          <p className="mt-3 text-sm text-surface-300">
            {media.status === MediaStatus.FAILED
              ? 'Processing failed'
              : 'Summary is still processing...'}
          </p>
        </div>
      </div>
    );
  }

  const { summary } = media;
  const keyPoints = Array.isArray(summary.keyPoints) ? summary.keyPoints : [];
  const actionItems = Array.isArray(summary.actionItems) ? summary.actionItems : [];
  const hasSidebar = keyPoints.length > 0 || actionItems.length > 0;

  return (
    <div className="animate-fade-in">
      <PageHeader title={media.originalName} subtitle="Summary">
        <a
          href={`/api/media/${media.id}/summary/export?format=md`}
          download
          className="rounded-md bg-surface-700 px-3 py-1.5 text-xs font-medium text-surface-200 transition-colors hover:bg-surface-600"
        >
          Download .md
        </a>
        {media.transcription && (
          <Link
            to={`/media/${media.id}/transcription`}
            className="rounded-md bg-surface-700 px-3 py-1.5 text-xs font-medium text-surface-200 transition-colors hover:bg-surface-600"
          >
            View Transcription
          </Link>
        )}
      </PageHeader>

      <div className="mb-6 flex flex-wrap gap-x-4 gap-y-1 text-xs text-surface-400">
        <span>Provider: {summary.provider}</span>
        {summary.model && <span>Model: {summary.model}</span>}
        <span>Type: {summary.type}</span>
        {summary.promptVersion && <span>Prompt: v{summary.promptVersion}</span>}
        <span>
          Generated: {new Date(summary.createdAt).toLocaleDateString()}
        </span>
      </div>

      <div
        className={
          hasSidebar
            ? 'grid gap-6 lg:grid-cols-[3fr_2fr]'
            : ''
        }
      >
        <div className="rounded-lg border border-surface-600 bg-surface-800 p-6 sm:p-8">
          <SummaryArticle text={summary.text} />
        </div>

        {hasSidebar && (
          <div className="space-y-6">
            <KeyPointsPanel points={keyPoints as string[]} />
            <ActionItemsList items={actionItems as string[]} />
          </div>
        )}
      </div>
    </div>
  );
}
