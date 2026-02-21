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
  ): Promise<TranscriptionResult>;
  supportedFormats(): string[];
}

export const TRANSCRIPTION_PROVIDER = Symbol('TRANSCRIPTION_PROVIDER');
