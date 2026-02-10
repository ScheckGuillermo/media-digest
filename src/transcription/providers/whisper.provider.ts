import { Injectable, NotImplementedException } from '@nestjs/common';
import {
  TranscriptionProvider,
  TranscriptionResult,
} from './transcription-provider.interface';

@Injectable()
export class WhisperProvider implements TranscriptionProvider {
  async transcribe(
    _audioBuffer: Buffer,
    _mimeType: string,
  ): Promise<TranscriptionResult> {
    // TODO: implement OpenAI Whisper API call
    throw new NotImplementedException('WhisperProvider.transcribe');
  }

  supportedFormats(): string[] {
    return ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'];
  }
}
