import { Module } from '@nestjs/common';
import OpenAI from 'openai';
import { QueueModule, StorageModule } from '@mediadigest/shared';
import { OpenAiProvider } from './providers/openai/openai.provider';
import { TRANSCRIPTION_PROVIDER } from './providers/transcription-provider.interface';
import { OpenAiConfig } from './providers/openai/openai.config';
import { OPENAI_CLIENT } from './providers/openai/utils';
import { TranscriptionProcessor } from './transcription.processor';
import { AudioChunkerService } from './chunking/audio-chunker.service';

@Module({
  imports: [StorageModule, QueueModule],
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
    TranscriptionProcessor,
    AudioChunkerService,
  ],
})
export class TranscriptionModule {}
