export const SUPPORTED_TRANSCRIPTION_MODELS = [
  'whisper-1',
  'gpt-4o-transcribe',
] as const;
export type TranscriptionModel =
  (typeof SUPPORTED_TRANSCRIPTION_MODELS)[number];

export const SUPPORTED_SUMMARIZATION_MODELS = [
  'claude-haiku-4-5-20251001',
] as const;
export type SummarizationModel =
  (typeof SUPPORTED_SUMMARIZATION_MODELS)[number];
