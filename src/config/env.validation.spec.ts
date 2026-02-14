import 'reflect-metadata';
import { validate } from './env.validation';

describe('env validation', () => {
  const requiredVars = {
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
    OPENAI_API_KEY: 'sk-test-key',
  };

  it('should pass with only required variables (defaults apply)', () => {
    const result = validate(requiredVars);

    expect(result.DATABASE_URL).toBe(requiredVars.DATABASE_URL);
    expect(result.OPENAI_API_KEY).toBe(requiredVars.OPENAI_API_KEY);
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
      STORAGE_PATH: '/data/uploads',
      MAX_FILE_SIZE: '52428800',
      ALLOWED_MIME_TYPES: 'audio/mpeg,video/mp4',
    });

    expect(result.PORT).toBe(4000);
    expect(result.OPENAI_TRANSCRIPTION_MODEL).toBe('whisper-2');
    expect(result.STORAGE_PATH).toBe('/data/uploads');
    expect(result.MAX_FILE_SIZE).toBe(52428800);
    expect(result.ALLOWED_MIME_TYPES).toBe('audio/mpeg,video/mp4');
  });

  it('should fail if DATABASE_URL is missing', () => {
    expect(() => validate({ OPENAI_API_KEY: 'sk-key' })).toThrow(
      'Environment validation failed',
    );
  });

  it('should fail if OPENAI_API_KEY is missing', () => {
    expect(() =>
      validate({ DATABASE_URL: 'postgresql://localhost/db' }),
    ).toThrow('Environment validation failed');
  });

  it('should fail if required variables are empty strings', () => {
    expect(() =>
      validate({ DATABASE_URL: '', OPENAI_API_KEY: '' }),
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
