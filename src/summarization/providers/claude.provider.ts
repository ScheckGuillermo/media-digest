import { Injectable, NotImplementedException } from '@nestjs/common';
import {
  SummarizationProvider,
  SummarizationOptions,
  SummarizationResult,
} from './summarization-provider.interface';

@Injectable()
export class ClaudeProvider implements SummarizationProvider {
  async summarize(
    _text: string,
    _options?: SummarizationOptions,
  ): Promise<SummarizationResult> {
    // TODO: implement Anthropic Claude API call
    throw new NotImplementedException('ClaudeProvider.summarize');
  }
}
