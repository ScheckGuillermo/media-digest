import configuration from './configuration';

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

    const config = configuration();

    expect(config.port).toBe(3000);
    expect(config.storage.path).toBe('./uploads');
    expect(config.upload.maxFileSize).toBe(104857600);
    expect(config.upload.allowedMimeTypes).toEqual([
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'video/mp4', 'video/webm',
    ]);
  });

  it('should read PORT and STORAGE_PATH from env', () => {
    process.env.PORT = '4000';
    process.env.STORAGE_PATH = '/data/media';

    const config = configuration();

    expect(config.port).toBe(4000);
    expect(config.storage.path).toBe('/data/media');
  });

  it('should parse ALLOWED_MIME_TYPES by commas', () => {
    process.env.ALLOWED_MIME_TYPES = 'audio/mpeg,video/mp4';

    const config = configuration();

    expect(config.upload.allowedMimeTypes).toEqual(['audio/mpeg', 'video/mp4']);
  });
});
