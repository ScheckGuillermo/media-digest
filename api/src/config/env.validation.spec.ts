import 'reflect-metadata';
import { validate } from './env.validation';

describe('api env validation', () => {
  const requiredVars = {
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  };

  it('should pass with only required variables (defaults apply)', () => {
    const result = validate(requiredVars);

    expect(result.DATABASE_URL).toBe(requiredVars.DATABASE_URL);
    expect(result.PORT).toBe(3000);
    expect(result.MAX_FILE_SIZE).toBe(104857600);
    expect(result.ALLOWED_MIME_TYPES).toBe(
      'audio/mpeg,audio/wav,audio/ogg,audio/mp4,video/mp4,video/webm',
    );
    // Shared defaults
    expect(result.STORAGE_PATH).toBe('../uploads');
    expect(result.REDIS_HOST).toBe('localhost');
    expect(result.REDIS_PORT).toBe(6379);
  });

  it('should pass with all variables set', () => {
    const result = validate({
      ...requiredVars,
      PORT: '4000',
      MAX_FILE_SIZE: '52428800',
      ALLOWED_MIME_TYPES: 'audio/mpeg,video/mp4',
      STORAGE_PATH: '/data/uploads',
      REDIS_HOST: 'redis-server',
      REDIS_PORT: '6380',
    });

    expect(result.PORT).toBe(4000);
    expect(result.MAX_FILE_SIZE).toBe(52428800);
    expect(result.ALLOWED_MIME_TYPES).toBe('audio/mpeg,video/mp4');
    expect(result.STORAGE_PATH).toBe('/data/uploads');
    expect(result.REDIS_HOST).toBe('redis-server');
    expect(result.REDIS_PORT).toBe(6380);
  });

  it('should fail if DATABASE_URL is missing', () => {
    expect(() => validate({})).toThrow('Environment validation failed');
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
