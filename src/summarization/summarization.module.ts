import { Module } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { SummarizationService } from './summarization.service';
import { ClaudeProvider } from './providers/claude/claude.provider';
import { SUMMARIZATION_PROVIDER } from './providers/summarization-provider.interface';
import { ClaudeConfig } from './providers/claude/claude.config';
import { ANTHROPIC_CLIENT } from './providers/claude/utils';

@Module({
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
    SummarizationService,
  ],
  exports: [SummarizationService],
})
export class SummarizationModule {}
