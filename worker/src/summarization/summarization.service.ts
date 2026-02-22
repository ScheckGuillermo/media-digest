import { Inject, Injectable } from '@nestjs/common';
import {
  SummarizationProvider,
  SummarizationOptions,
  SummarizationResult,
  SUMMARIZATION_PROVIDER,
} from './providers/summarization-provider.interface';

@Injectable()
export class SummarizationService {
  constructor(
    @Inject(SUMMARIZATION_PROVIDER)
    private readonly provider: SummarizationProvider,
  ) {}

  summarize(
    text: string,
    options?: SummarizationOptions,
  ): Promise<SummarizationResult> {
    return this.provider.summarize(text, options);
  }
}
