export const MediaStatus = {
  PENDING: 'PENDING',
  UPLOADING: 'UPLOADING',
  TRANSCRIBING: 'TRANSCRIBING',
  SUMMARIZING: 'SUMMARIZING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

export type MediaStatus = (typeof MediaStatus)[keyof typeof MediaStatus];

export interface TranscriptionSegment {
  start: number;
  end: number;
  text: string;
}

export interface Transcription {
  id: string;
  mediaId: string;
  text: string;
  language: string | null;
  duration: number | null;
  segments: TranscriptionSegment[] | null;
  provider: string;
  model: string | null;
  createdAt: string;
}

export interface Summary {
  id: string;
  mediaId: string;
  text: string;
  type: string;
  actionItems: string[] | null;
  keyPoints: string[] | null;
  provider: string;
  model: string | null;
  promptVersion: string | null;
  createdAt: string;
}

export interface Media {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  status: MediaStatus;
  storagePath: string | null;
  createdAt: string;
  updatedAt: string;
  errorMessage: string | null;
  transcriptionModel: string | null;
  summarizationModel: string | null;
  transcription?: Transcription | null;
  summary?: Summary | null;
}

export const TRANSCRIPTION_MODELS = ['whisper-1', 'gpt-4o-transcribe'] as const;
export const SUMMARIZATION_MODELS = ['claude-haiku-4-5-20251001'] as const;

export type TranscriptionModel = (typeof TRANSCRIPTION_MODELS)[number];
export type SummarizationModel = (typeof SUMMARIZATION_MODELS)[number];

export const MAX_FILE_SIZE = 104_857_600; // 100 MB

export const ALLOWED_MIME_TYPES = [
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
  'audio/mp4',
  'video/mp4',
  'video/webm',
] as const;
