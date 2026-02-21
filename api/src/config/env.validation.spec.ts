import 'reflect-metadata';
import { validate } from './env.validation';

describe('env validation', () => {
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
    expect(result.ANTHROPIC_MODEL).toBe('claude-haiku-4-5-20251001');
    expect(result.PORT).toBe(3000);
    expect(result.OPENAI_TRANSCRIPTION_MODEL).toBe('whisper-1');
    expect(result.STORAGE_PATH).toBe('./uploads');
    expect(result.MAX_FILE_SIZE).toBe(104857600);
    expect(result.ALLOWED_MIME_TYPES).toBe(
      'audio/mpeg,audio/wav,audio/ogg,audio/mp4,video/mp4,video/webm',
    );
  });

  it('should pass with all variables set', () => {
    const result = validate({
      ...requiredVars,
      PORT: '4000',
      OPENAI_TRANSCRIPTION_MODEL: 'whisper-2',
      ANTHROPIC_MODEL: 'claude-sonnet-4-5-20250514',
      STORAGE_PATH: '/data/uploads',
      MAX_FILE_SIZE: '52428800',
      ALLOWED_MIME_TYPES: 'audio/mpeg,video/mp4',
    });

    expect(result.PORT).toBe(4000);
    expect(result.OPENAI_TRANSCRIPTION_MODEL).toBe('whisper-2');
    expect(result.ANTHROPIC_MODEL).toBe('claude-sonnet-4-5-20250514');
    expect(result.STORAGE_PATH).toBe('/data/uploads');
    expect(result.MAX_FILE_SIZE).toBe(52428800);
    expect(result.ALLOWED_MIME_TYPES).toBe('audio/mpeg,video/mp4');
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

  it('should fail if PORT is not numeric', () => {
    expect(() => validate({ ...requiredVars, PORT: 'abc' })).toThrow(
      'Environment validation failed',
    );
  });

  it('should fail if MAX_FILE_SIZE is not numeric', () => {
    expect(() => validate({ ...requiredVars, MAX_FILE_SIZE: 'abc' })).toThrow(
      'Environment validation failed',
    );
  });
});
