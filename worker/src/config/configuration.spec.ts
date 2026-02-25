import configuration from './configuration';
import { withSavedEnv } from '@mediadigest/shared';

describe('configuration (worker)', () => {
  withSavedEnv();

  it('should return defaults when no env vars are set', () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_TRANSCRIPTION_MODEL;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_MODEL;
    delete process.env.ANTHROPIC_MAX_TOKENS;

    const config = configuration();

    expect(config.openai.apiKey).toBeUndefined();
    expect(config.openai.transcriptionModel).toBe('whisper-1');
    expect(config.anthropic.apiKey).toBeUndefined();
    expect(config.anthropic.model).toBe('claude-haiku-4-5-20251001');
    expect(config.anthropic.maxTokens).toBe(8192);
  });

  it('should read OPENAI_API_KEY and OPENAI_TRANSCRIPTION_MODEL from env', () => {
    process.env.OPENAI_API_KEY = 'sk-test-key';
    process.env.OPENAI_TRANSCRIPTION_MODEL = 'gpt-4o-transcribe';

    const config = configuration();

    expect(config.openai.apiKey).toBe('sk-test-key');
    expect(config.openai.transcriptionModel).toBe('gpt-4o-transcribe');
  });

  it('should read ANTHROPIC_API_KEY, ANTHROPIC_MODEL, and ANTHROPIC_MAX_TOKENS from env', () => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test-key';
    process.env.ANTHROPIC_MODEL = 'claude-sonnet-4-5-20250514';
    process.env.ANTHROPIC_MAX_TOKENS = '16384';

    const config = configuration();

    expect(config.anthropic.apiKey).toBe('sk-ant-test-key');
    expect(config.anthropic.model).toBe('claude-sonnet-4-5-20250514');
    expect(config.anthropic.maxTokens).toBe(16384);
  });
});
