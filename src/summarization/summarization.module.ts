import { Module } from '@nestjs/common';
import { SummarizationService } from './summarization.service';
import { ClaudeProvider } from './providers/claude.provider';
import { SUMMARIZATION_PROVIDER } from './providers/summarization-provider.interface';

@Module({
  providers: [
    {
      provide: SUMMARIZATION_PROVIDER,
      useClass: ClaudeProvider,
    },
    SummarizationService,
  ],
  exports: [SummarizationService],
})
export class SummarizationModule {}
