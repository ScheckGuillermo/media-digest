import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { listMedia, type ListMediaParams } from '@/api/media';

export function useMediaList(params: ListMediaParams = {}) {
  return useQuery({
    queryKey: ['media', 'list', params],
    queryFn: () => listMedia(params),
    placeholderData: keepPreviousData,
  });
}
