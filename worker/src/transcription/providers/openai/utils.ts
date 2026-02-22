import { AudioResponseFormat } from "openai/resources/index";

export const OPENAI_CLIENT = Symbol('OPENAI_CLIENT');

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
  responseFormat: AudioResponseFormat;
  supportsSegments: boolean;
  supportsLanguageDetection: boolean;
};

export const TRANSCRIPTION_MODELS: Record<string, TranscriptionModelCapabilities> = {
  'whisper-1': {
    maxUploadBytes: 25 * 1024 * 1024 /* 25 MB */,
    responseFormat: 'verbose_json',
    supportsSegments: true,
    supportsLanguageDetection: true,
  },
  'gpt-4o-transcribe': {
    maxUploadBytes: 25 * 1024 * 1024 /* 25 MB */,
    responseFormat: 'json',
    supportsSegments: false,
    supportsLanguageDetection: false,
  },
};
