import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import Anthropic, {
  APIConnectionError,
  APIError,
  AuthenticationError,
  RateLimitError,
} from '@anthropic-ai/sdk';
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
  private readonly logger = new Logger(ClaudeProvider.name);

  constructor(
    @Inject(ANTHROPIC_CLIENT) private readonly client: Anthropic,
    private readonly claudeConfig: ClaudeConfig,
  ) {}

  async summarize(
    text: string,
    options?: SummarizationOptions,
  ): Promise<SummarizationResult> {
    const systemPrompt = buildSystemPrompt(options?.type, options?.maxLength);

    try {
      const response = await this.client.messages.create({
        model: this.claudeConfig.model,
        max_tokens: 4096,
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
        throw new InternalServerErrorException(
          'Claude did not return a tool_use response',
        );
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
    } catch (error) {
      if (error instanceof InternalServerErrorException) {
        throw error;
      }
      this.handleApiError(error);
    }
  }

  private handleApiError(error: unknown): never {
    if (error instanceof AuthenticationError) {
      this.logger.error(
        'Anthropic authentication failed — check ANTHROPIC_API_KEY',
      );
      throw new InternalServerErrorException(
        'Summarization service authentication failed',
      );
    }

    if (error instanceof RateLimitError) {
      this.logger.error('Anthropic rate limit exceeded');
      throw new InternalServerErrorException(
        'Summarization service rate limit exceeded',
      );
    }

    if (error instanceof APIConnectionError) {
      this.logger.error('Failed to connect to Anthropic API');
      throw new InternalServerErrorException(
        'Summarization service connection failed',
      );
    }

    if (error instanceof APIError) {
      this.logger.error(
        `Anthropic API error: ${error.status} — ${error.message}`,
      );
      throw new InternalServerErrorException('Summarization service error');
    }

    this.logger.error('Unexpected summarization error', error);
    throw new InternalServerErrorException('Unexpected summarization error');
  }
}
