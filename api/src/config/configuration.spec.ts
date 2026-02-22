import configuration from './configuration';
import { version as pkgVersion } from '../../package.json';

describe('configuration (api)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should return defaults when no env vars are set', () => {
    delete process.env.PORT;
    delete process.env.MAX_FILE_SIZE;
    delete process.env.ALLOWED_MIME_TYPES;

    const config = configuration();

    expect(config.version).toBe(pkgVersion);
    expect(config.port).toBe(3000);
    expect(config.upload.maxFileSize).toBe(104857600);
    expect(config.upload.allowedMimeTypes).toEqual([
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'video/mp4', 'video/webm',
    ]);
  });

  it('should return version from package.json', () => {
    const config = configuration();

    expect(config.version).toBe(pkgVersion);
    expect(typeof config.version).toBe('string');
  });

  it('should read PORT from env', () => {
    process.env.PORT = '4000';

    const config = configuration();

    expect(config.port).toBe(4000);
  });

  it('should parse ALLOWED_MIME_TYPES by commas', () => {
    process.env.ALLOWED_MIME_TYPES = 'audio/mpeg,video/mp4';

    const config = configuration();

    expect(config.upload.allowedMimeTypes).toEqual(['audio/mpeg', 'video/mp4']);
  });

  it('should read MAX_FILE_SIZE from env', () => {
    process.env.MAX_FILE_SIZE = '52428800';

    const config = configuration();

    expect(config.upload.maxFileSize).toBe(52428800);
  });
});
