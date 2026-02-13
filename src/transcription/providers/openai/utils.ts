export const MIME_TO_EXTENSION: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

export type TranscriptionModelCapabilities = {
  maxUploadBytes: number;
};

export const TRANSCRIPTION_MODELS: Record<string, TranscriptionModelCapabilities> = {
  'gpt-4o-transcribe': {
    maxUploadBytes: 25 * 1024 * 1024, // 25 MB
  },
  'whisper-1': {
    maxUploadBytes: 25 * 1024 * 1024, // 25 MB
  },
};
