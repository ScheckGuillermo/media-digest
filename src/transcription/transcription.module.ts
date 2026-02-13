import { Module } from '@nestjs/common';
import { TranscriptionService } from './transcription.service';
import { OpenAiProvider } from './providers/openai/openai.provider';
import { TRANSCRIPTION_PROVIDER } from './providers/transcription-provider.interface';

@Module({
  providers: [
    {
      provide: TRANSCRIPTION_PROVIDER,
      useClass: OpenAiProvider,
    },
    TranscriptionService,
  ],
  exports: [TranscriptionService],
})
export class TranscriptionModule {}
