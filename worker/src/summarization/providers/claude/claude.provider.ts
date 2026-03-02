import { Inject, Injectable } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import {
  SummarizationProvider,
  SummarizationOptions,
  SummarizationResult,
} from '../summarization-provider.interface';
import { ANTHROPIC_CLIENT, SUMMARY_TOOL } from './utils';
import { ClaudeConfig } from './claude.config';
import {
  buildSystemPrompt,
  PROMPT_VERSION,
} from '../../prompts/summarization.prompt';

@Injectable()
export class ClaudeProvider implements SummarizationProvider {
  constructor(
    @Inject(ANTHROPIC_CLIENT) private readonly client: Anthropic,
    private readonly claudeConfig: ClaudeConfig,
  ) {}

  async summarize(
    text: string,
    options?: SummarizationOptions,
  ): Promise<SummarizationResult> {
    const systemPrompt = buildSystemPrompt(options?.maxLength);

    const effectiveModel = options?.model ?? this.claudeConfig.model;

    const response = await this.client.messages.create({
      model: effectiveModel,
      max_tokens: this.claudeConfig.maxTokens,
      system: systemPrompt,
      tools: [SUMMARY_TOOL],
      tool_choice: { type: 'tool', name: 'save_summary' },
      messages: [
        {
          role: 'user',
          content: `Please summarize the following transcription:\n\n${text}`,
        },
      ],
    });

    const toolBlock = response.content.find(
      (block) => block.type === 'tool_use',
    );

    if (!toolBlock || toolBlock.type !== 'tool_use') {
      throw new Error('Claude did not return a tool_use response');
    }

    const input = toolBlock.input as {
      text: string;
      keyPoints: string[];
      actionItems: string[];
    };

    return {
      text: input.text,
      keyPoints: input.keyPoints,
      actionItems: input.actionItems,
      provider: 'claude',
      promptVersion: PROMPT_VERSION,
    };
  }
}
