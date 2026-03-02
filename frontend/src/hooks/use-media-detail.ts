import { useQuery } from '@tanstack/react-query';
import { getMedia } from '@/api/media';
import { MediaStatus } from '@/types/media';

const PROCESSING_STATUSES = new Set<string>([
  MediaStatus.PENDING,
  MediaStatus.UPLOADING,
  MediaStatus.TRANSCRIBING,
  MediaStatus.SUMMARIZING,
]);

export function useMediaDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['media', 'detail', id],
    queryFn: () => getMedia(id!),
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status && PROCESSING_STATUSES.has(status)) {
        return 3000;
      }
      return false;
    },
  });
}
