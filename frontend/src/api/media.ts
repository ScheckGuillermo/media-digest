import type { Media } from '@/types/media';
import type { PaginatedData } from '@/types/api';
import { apiGet, apiDelete } from './client';

export interface ListMediaParams {
  skip?: number;
  take?: number;
  status?: string;
}

export function listMedia(params: ListMediaParams = {}): Promise<PaginatedData<Media>> {
  const search = new URLSearchParams();
  if (params.skip !== undefined) search.set('skip', String(params.skip));
  if (params.take !== undefined) search.set('take', String(params.take));
  if (params.status) search.set('status', params.status);
  const qs = search.toString();
  return apiGet<PaginatedData<Media>>(`/api/media${qs ? `?${qs}` : ''}`);
}

export function getMedia(id: string): Promise<Media> {
  return apiGet<Media>(`/api/media/${id}`);
}

export interface UploadMediaOptions {
  file: File;
  transcriptionModel?: string;
  summarizationModel?: string;
  onProgress?: (percent: number) => void;
}

export function uploadMedia(options: UploadMediaOptions): Promise<Media> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', options.file);
    if (options.transcriptionModel) {
      formData.append('transcriptionModel', options.transcriptionModel);
    }
    if (options.summarizationModel) {
      formData.append('summarizationModel', options.summarizationModel);
    }

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/media');

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && options.onProgress) {
        options.onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const json = JSON.parse(xhr.responseText);
          resolve(json.data);
        } catch {
          reject(new Error('Invalid JSON response'));
        }
      } else {
        try {
          const body = JSON.parse(xhr.responseText);
          reject(new Error(body.message || xhr.statusText));
        } catch {
          reject(new Error(xhr.statusText));
        }
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Network error')));
    xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));

    xhr.send(formData);
  });
}

export function deleteMedia(id: string): Promise<{ deleted: boolean }> {
  return apiDelete<{ deleted: boolean }>(`/api/media/${id}`);
}
