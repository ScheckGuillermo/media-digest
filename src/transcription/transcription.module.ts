import { Module } from '@nestjs/common';
import { TranscriptionService } from './transcription.service';
import { WhisperProvider } from './providers/whisper.provider';
import { TRANSCRIPTION_PROVIDER } from './providers/transcription-provider.interface';

@Module({
  providers: [
    {
      provide: TRANSCRIPTION_PROVIDER,
      useClass: WhisperProvider,
    },
    TranscriptionService,
  ],
  exports: [TranscriptionService],
})
export class TranscriptionModule {}
