import { useSearchParams } from 'react-router';
import { PageHeader } from '@/components/layout/page-header';
import { StatusFilter } from '@/components/media/status-filter';
import { MediaGrid } from '@/components/media/media-grid';
import { Pagination } from '@/components/media/pagination';
import { GridSkeleton } from '@/components/shared/loading-skeleton';
import { ErrorDisplay } from '@/components/shared/error-display';
import { EmptyState } from '@/components/shared/empty-state';
import { useMediaList } from '@/hooks/use-media-list';
import { useDeleteMedia } from '@/hooks/use-delete-media';

const PAGE_SIZE = 12;

export default function MediaListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));

  const { data, isLoading, error, refetch } = useMediaList({
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    status: status || undefined,
  });

  const deleteMutation = useDeleteMedia();

  const setStatus = (s: string) => {
    const next = new URLSearchParams(searchParams);
    if (s) {
      next.set('status', s);
    } else {
      next.delete('status');
    }
    next.delete('page');
    setSearchParams(next);
  };

  const setPage = (p: number) => {
    const next = new URLSearchParams(searchParams);
    if (p > 1) {
      next.set('page', String(p));
    } else {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 0;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Library" subtitle="Your processed media files" />

      <div className="mb-6">
        <StatusFilter value={status} onChange={setStatus} />
      </div>

      {isLoading && <GridSkeleton />}

      {error && (
        <ErrorDisplay
          message={error instanceof Error ? error.message : 'Failed to load media'}
          onRetry={() => refetch()}
        />
      )}

      {data && data.data.length === 0 && (
        <EmptyState
          message={status ? 'No media with this status' : 'No media uploaded yet'}
          actionLabel={status ? undefined : 'Upload your first file'}
          actionTo={status ? undefined : '/'}
        />
      )}

      {data && data.data.length > 0 && (
        <>
          <MediaGrid
            items={data.data}
            onDelete={(id) => deleteMutation.mutate(id)}
          />
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
