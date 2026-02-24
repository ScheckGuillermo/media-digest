import 'reflect-metadata';
import { validate } from './env.validation';

describe('worker env validation', () => {
  const requiredVars = {
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
    OPENAI_API_KEY: 'sk-test-key',
    ANTHROPIC_API_KEY: 'sk-ant-test-key',
  };

  it('should pass with only required variables (defaults apply)', () => {
    const result = validate(requiredVars);

    expect(result.DATABASE_URL).toBe(requiredVars.DATABASE_URL);
    expect(result.OPENAI_API_KEY).toBe(requiredVars.OPENAI_API_KEY);
    expect(result.ANTHROPIC_API_KEY).toBe(requiredVars.ANTHROPIC_API_KEY);
    expect(result.OPENAI_TRANSCRIPTION_MODEL).toBe('whisper-1');
    expect(result.ANTHROPIC_MODEL).toBe('claude-haiku-4-5-20251001');
    // Shared defaults
    expect(result.STORAGE_PATH).toBe('../uploads');
    expect(result.REDIS_HOST).toBe('localhost');
    expect(result.REDIS_PORT).toBe(6379);
  });

  it('should pass with all variables set', () => {
    const result = validate({
      ...requiredVars,
      OPENAI_TRANSCRIPTION_MODEL: 'gpt-4o-transcribe',
      ANTHROPIC_MODEL: 'claude-sonnet-4-5-20250514',
      STORAGE_PATH: '/data/uploads',
      REDIS_HOST: 'redis-server',
      REDIS_PORT: '6380',
    });

    expect(result.OPENAI_TRANSCRIPTION_MODEL).toBe('gpt-4o-transcribe');
    expect(result.ANTHROPIC_MODEL).toBe('claude-sonnet-4-5-20250514');
    expect(result.STORAGE_PATH).toBe('/data/uploads');
    expect(result.REDIS_HOST).toBe('redis-server');
    expect(result.REDIS_PORT).toBe(6380);
  });

  it('should fail if DATABASE_URL is missing', () => {
    const { DATABASE_URL: _, ...rest } = requiredVars;
    expect(() => validate(rest)).toThrow('Environment validation failed');
  });

  it('should fail if OPENAI_API_KEY is missing', () => {
    const { OPENAI_API_KEY: _, ...rest } = requiredVars;
    expect(() => validate(rest)).toThrow('Environment validation failed');
  });

  it('should fail if ANTHROPIC_API_KEY is missing', () => {
    const { ANTHROPIC_API_KEY: _, ...rest } = requiredVars;
    expect(() => validate(rest)).toThrow('Environment validation failed');
  });

  it('should fail if required variables are empty strings', () => {
    expect(() =>
      validate({ DATABASE_URL: '', OPENAI_API_KEY: '', ANTHROPIC_API_KEY: '' }),
    ).toThrow('Environment validation failed');
  });
});
