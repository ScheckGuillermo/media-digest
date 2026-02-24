import configuration from './configuration';

describe('configuration (shared)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should return defaults when no env vars are set', () => {
    delete process.env.STORAGE_PATH;
    delete process.env.REDIS_HOST;
    delete process.env.REDIS_PORT;

    const config = configuration();

    expect(config.database.url).toBeUndefined();
    expect(config.storage.path).toBe('../uploads');
    expect(config.redis.host).toBe('localhost');
    expect(config.redis.port).toBe(6379);
  });

  it('should read DATABASE_URL from env', () => {
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';

    const config = configuration();

    expect(config.database.url).toBe('postgresql://user:pass@localhost:5432/db');
  });

  it('should read STORAGE_PATH from env', () => {
    process.env.STORAGE_PATH = '/data/media';

    const config = configuration();

    expect(config.storage.path).toBe('/data/media');
  });

  it('should read REDIS_HOST and REDIS_PORT from env', () => {
    process.env.REDIS_HOST = 'custom-host';
    process.env.REDIS_PORT = '6380';

    const config = configuration();

    expect(config.redis.host).toBe('custom-host');
    expect(config.redis.port).toBe(6380);
  });
});
