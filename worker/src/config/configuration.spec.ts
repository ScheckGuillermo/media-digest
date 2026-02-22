import configuration from './configuration';

describe('configuration (worker)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should return defaults when no env vars are set', () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_TRANSCRIPTION_MODEL;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_MODEL;

    const config = configuration();

    expect(config.openai.apiKey).toBeUndefined();
    expect(config.openai.transcriptionModel).toBe('whisper-1');
    expect(config.anthropic.apiKey).toBeUndefined();
    expect(config.anthropic.model).toBe('claude-haiku-4-5-20251001');
  });

  it('should read OPENAI_API_KEY and OPENAI_TRANSCRIPTION_MODEL from env', () => {
    process.env.OPENAI_API_KEY = 'sk-test-key';
    process.env.OPENAI_TRANSCRIPTION_MODEL = 'gpt-4o-transcribe';

    const config = configuration();

    expect(config.openai.apiKey).toBe('sk-test-key');
    expect(config.openai.transcriptionModel).toBe('gpt-4o-transcribe');
  });

  it('should read ANTHROPIC_API_KEY and ANTHROPIC_MODEL from env', () => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test-key';
    process.env.ANTHROPIC_MODEL = 'claude-sonnet-4-5-20250514';

    const config = configuration();

    expect(config.anthropic.apiKey).toBe('sk-ant-test-key');
    expect(config.anthropic.model).toBe('claude-sonnet-4-5-20250514');
  });
});
