import { ConfigService } from '@nestjs/config';
import Anthropic, {
  APIConnectionError,
  APIError,
  AuthenticationError,
  RateLimitError,
} from '@anthropic-ai/sdk';
import { ClaudeProvider } from './claude.provider';
import { ClaudeConfig } from './claude.config';
import { PROMPT_VERSION } from '../../prompts/summarization.prompt';

const mockCreate = jest.fn();

function createMockClient(): Anthropic {
  return {
    messages: { create: mockCreate },
  } as unknown as Anthropic;
}

function createConfig(
  apiKey = 'sk-ant-test-key',
  model = 'claude-haiku-4-5-20251001',
  maxTokens = 8192,
): ClaudeConfig {
  const configService = {
    get: jest.fn().mockImplementation((key: string) => {
      if (key === 'anthropic.apiKey') return apiKey;
      if (key === 'anthropic.model') return model;
      if (key === 'anthropic.maxTokens') return maxTokens;
      return undefined;
    }),
  } as unknown as ConfigService;
  return new ClaudeConfig(configService);
}

function createToolUseResponse(input: Record<string, unknown>) {
  return {
    content: [
      {
        type: 'tool_use',
        id: 'toolu_test',
        name: 'save_summary',
        input,
      },
    ],
  };
}

describe('ClaudeProvider', () => {
  let provider: ClaudeProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    provider = new ClaudeProvider(createMockClient(), createConfig());
  });

  describe('summarize', () => {
    const sampleText = 'This is a transcription of a meeting about project updates.';

    it('should return structured summary from tool_use response', async () => {
      mockCreate.mockResolvedValue(
        createToolUseResponse({
          text: 'Meeting covered project updates.',
          keyPoints: ['Project is on track', 'Budget approved'],
          actionItems: ['Send report by Friday'],
        }),
      );

      const result = await provider.summarize(sampleText);

      expect(result).toEqual({
        text: 'Meeting covered project updates.',
        keyPoints: ['Project is on track', 'Budget approved'],
        actionItems: ['Send report by Friday'],
        provider: 'claude',
        promptVersion: PROMPT_VERSION,
      });
    });

    it('should pass correct parameters to Anthropic API', async () => {
      mockCreate.mockResolvedValue(
        createToolUseResponse({
          text: 'Summary',
          keyPoints: [],
          actionItems: [],
        }),
      );

      await provider.summarize(sampleText);

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 8192,
          tool_choice: { type: 'tool', name: 'save_summary' },
          messages: [
            {
              role: 'user',
              content: `Please summarize the following transcription:\n\n${sampleText}`,
            },
          ],
        }),
      );
    });

    it('should use lecture-specific system prompt', async () => {
      mockCreate.mockResolvedValue(
        createToolUseResponse({
          text: 'Summary',
          keyPoints: [],
          actionItems: [],
        }),
      );

      await provider.summarize(sampleText);

      const callArgs = mockCreate.mock.calls[0][0];
      expect(callArgs.system).toContain('lecture summarization assistant');
      expect(callArgs.system).toContain('Key concepts and definitions');
    });

    it('should throw when no tool_use block returned', async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: 'text', text: 'Some text response' }],
      });

      await expect(provider.summarize(sampleText)).rejects.toThrow(
        'Claude did not return a tool_use response',
      );
    });

    it('should return provider and promptVersion in result', async () => {
      mockCreate.mockResolvedValue(
        createToolUseResponse({
          text: 'Summary',
          keyPoints: [],
          actionItems: [],
        }),
      );

      const result = await provider.summarize(sampleText);

      expect(result.provider).toBe('claude');
      expect(result.promptVersion).toBe(PROMPT_VERSION);
    });

    it('should use configured model', async () => {
      const customProvider = new ClaudeProvider(
        createMockClient(),
        createConfig('sk-ant-key', 'claude-sonnet-4-5-20250514'),
      );

      mockCreate.mockResolvedValue(
        createToolUseResponse({
          text: 'Summary',
          keyPoints: [],
          actionItems: [],
        }),
      );

      await customProvider.summarize(sampleText);

      expect(mockCreate.mock.calls[0][0].model).toBe('claude-sonnet-4-5-20250514');
    });

    it('should use model from options when provided', async () => {
      mockCreate.mockResolvedValue(
        createToolUseResponse({
          text: 'Summary',
          keyPoints: [],
          actionItems: [],
        }),
      );

      await provider.summarize(sampleText, { model: 'claude-sonnet-4-5-20250514' });

      expect(mockCreate.mock.calls[0][0].model).toBe('claude-sonnet-4-5-20250514');
    });

    it('should use config default when options.model is undefined', async () => {
      mockCreate.mockResolvedValue(
        createToolUseResponse({
          text: 'Summary',
          keyPoints: [],
          actionItems: [],
        }),
      );

      await provider.summarize(sampleText, { model: undefined });

      expect(mockCreate.mock.calls[0][0].model).toBe('claude-haiku-4-5-20251001');
    });
  });

  describe('API error propagation', () => {
    const sampleText = 'Some transcription text';

    it('should propagate AuthenticationError', async () => {
      mockCreate.mockRejectedValue(
        new AuthenticationError(401, undefined, 'Unauthorized', new Headers()),
      );

      await expect(provider.summarize(sampleText)).rejects.toThrow(
        AuthenticationError,
      );
    });

    it('should propagate RateLimitError', async () => {
      mockCreate.mockRejectedValue(
        new RateLimitError(429, undefined, 'Rate limited', new Headers()),
      );

      await expect(provider.summarize(sampleText)).rejects.toThrow(
        RateLimitError,
      );
    });

    it('should propagate APIConnectionError', async () => {
      mockCreate.mockRejectedValue(
        new APIConnectionError({ cause: new Error('Connection failed') }),
      );

      await expect(provider.summarize(sampleText)).rejects.toThrow(
        APIConnectionError,
      );
    });

    it('should propagate generic APIError', async () => {
      mockCreate.mockRejectedValue(
        new APIError(500, undefined, 'Server error', new Headers()),
      );

      await expect(provider.summarize(sampleText)).rejects.toThrow(APIError);
    });

    it('should propagate unexpected errors', async () => {
      mockCreate.mockRejectedValue(new Error('Something unexpected'));

      await expect(provider.summarize(sampleText)).rejects.toThrow(
        'Something unexpected',
      );
    });
  });
});
