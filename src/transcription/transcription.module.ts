import { Module } from '@nestjs/common';
import OpenAI from 'openai';
import { TranscriptionService } from './transcription.service';
import { OpenAiProvider } from './providers/openai/openai.provider';
import { TRANSCRIPTION_PROVIDER } from './providers/transcription-provider.interface';
import { OpenAiConfig } from './providers/openai/openai.config';
import { OPENAI_CLIENT } from './providers/openai/utils';

@Module({
  providers: [
    {
      provide: OPENAI_CLIENT,
      useFactory: (config: OpenAiConfig) => new OpenAI({ apiKey: config.apiKey }),
      inject: [OpenAiConfig],
    },
    {
      provide: TRANSCRIPTION_PROVIDER,
      useClass: OpenAiProvider,
    },
    OpenAiConfig,
    TranscriptionService,
  ],
  exports: [TranscriptionService],
})
export class TranscriptionModule {}
