import { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { uploadMedia, type UploadMediaOptions } from '@/api/media';
import type { Media } from '@/types/media';

export function useUploadMedia() {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState(0);

  const mutation = useMutation({
    mutationFn: (options: Omit<UploadMediaOptions, 'onProgress'>) =>
      uploadMedia({ ...options, onProgress: setProgress }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media', 'list'] });
    },
    onSettled: () => {
      setProgress(0);
    },
  });

  const reset = useCallback(() => {
    mutation.reset();
    setProgress(0);
  }, [mutation]);

  return { ...mutation, progress, reset } as const;
}

export type UploadMutation = ReturnType<typeof useUploadMedia>;
export type UploadResult = Media;
