import { Inject, Injectable } from '@nestjs/common';
import {
  TranscriptionProvider,
  TranscriptionResult,
  TRANSCRIPTION_PROVIDER,
} from './providers/transcription-provider.interface';

@Injectable()
export class TranscriptionService {
  constructor(
    @Inject(TRANSCRIPTION_PROVIDER)
    private readonly provider: TranscriptionProvider,
  ) {}

  transcribe(
    audioBuffer: Buffer,
    mimeType: string,
  ): Promise<TranscriptionResult> {
    return this.provider.transcribe(audioBuffer, mimeType);
  }

  supportedFormats(): string[] {
    return this.provider.supportedFormats();
  }
}
