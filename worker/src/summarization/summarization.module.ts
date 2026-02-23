import { Module } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { QueueModule } from '@mediadigest/shared';
import { ClaudeProvider } from './providers/claude/claude.provider';
import { SUMMARIZATION_PROVIDER } from './providers/summarization-provider.interface';
import { ClaudeConfig } from './providers/claude/claude.config';
import { ANTHROPIC_CLIENT } from './providers/claude/utils';
import { SummarizationProcessor } from './summarization.processor';

@Module({
  imports: [QueueModule],
  providers: [
    {
      provide: ANTHROPIC_CLIENT,
      useFactory: (config: ClaudeConfig) =>
        new Anthropic({ apiKey: config.apiKey }),
      inject: [ClaudeConfig],
    },
    {
      provide: SUMMARIZATION_PROVIDER,
      useClass: ClaudeProvider,
    },
    ClaudeConfig,
    SummarizationProcessor,
  ],
})
export class SummarizationModule {}
