import configuration from './configuration';
import { version as pkgVersion } from '../../package.json';

describe('configuration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should return defaults when no env vars are set', () => {
    delete process.env.PORT;
    delete process.env.STORAGE_PATH;
    delete process.env.MAX_FILE_SIZE;
    delete process.env.ALLOWED_MIME_TYPES;
    delete process.env.OPENAI_API_KEY;

    const config = configuration();

    expect(config.port).toBe(3000);
    expect(config.storage.path).toBe('./uploads');
    expect(config.upload.maxFileSize).toBe(104857600);
    expect(config.upload.allowedMimeTypes).toEqual([
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'video/mp4', 'video/webm',
    ]);
    expect(config.openai.apiKey).toBeUndefined();
    expect(config.anthropic.apiKey).toBeUndefined();
    expect(config.anthropic.model).toBe('claude-haiku-4-5-20251001');
    expect(config.version).toBe(pkgVersion);
  });

  it('should return version from package.json', () => {
    const config = configuration();

    expect(config.version).toBe(pkgVersion);
    expect(typeof config.version).toBe('string');
  });

  it('should read ANTHROPIC_API_KEY and ANTHROPIC_MODEL from env', () => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test-key';
    process.env.ANTHROPIC_MODEL = 'claude-sonnet-4-5-20250514';

    const config = configuration();

    expect(config.anthropic.apiKey).toBe('sk-ant-test-key');
    expect(config.anthropic.model).toBe('claude-sonnet-4-5-20250514');
  });

  it('should read PORT and STORAGE_PATH from env', () => {
    process.env.PORT = '4000';
    process.env.STORAGE_PATH = '/data/media';

    const config = configuration();

    expect(config.port).toBe(4000);
    expect(config.storage.path).toBe('/data/media');
  });

  it('should read OPENAI_API_KEY from env', () => {
    process.env.OPENAI_API_KEY = 'sk-test-key';

    const config = configuration();

    expect(config.openai.apiKey).toBe('sk-test-key');
  });

  it('should parse ALLOWED_MIME_TYPES by commas', () => {
    process.env.ALLOWED_MIME_TYPES = 'audio/mpeg,video/mp4';

    const config = configuration();

    expect(config.upload.allowedMimeTypes).toEqual(['audio/mpeg', 'video/mp4']);
  });
});
