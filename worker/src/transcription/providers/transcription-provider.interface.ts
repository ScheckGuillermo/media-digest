export interface TranscriptionResult {
  text: string;
  provider: string;
  language?: string;
  duration?: number;
  segments?: Array<{ start: number; end: number; text: string }>;
}

export interface TranscriptionProvider {
  transcribe(
    audioBuffer: Buffer,
    mimeType: string,
    model?: string,
  ): Promise<TranscriptionResult>;
  supportedFormats(): string[];
  maxFileSize(model?: string): number;
}

export const TRANSCRIPTION_PROVIDER = Symbol('TRANSCRIPTION_PROVIDER');
